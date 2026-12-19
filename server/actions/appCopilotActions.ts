"use server";

import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { checkAiRateLimit } from "@/server/security/rateLimiter";
import { AppSpecSchema, FieldSchema } from "@/lib/schemas/appSpecSchema";
import { DEFAULT_FIELD_COMPONENTS } from "@/lib/schema-evolution/validateSemanticSpec";
import { CopilotApprovalSchema, CopilotProposalSchema, type CopilotProposal } from "@/lib/schemas/appCopilotSchema";
import { CopilotChangeError, prepareCopilotChanges } from "@/lib/schema-evolution/appCopilotChanges";
import { findBreakingChanges, type ExistingRecord } from "@/lib/schema-evolution/diffAppSpec";
import { assertBusinessConfig, BusinessRuleError } from "@/server/services/businessRecords";
import { saveSpecSnapshot, SYSTEM_ENTITIES } from "@/server/services/specHistory";

function getGoogleAI() {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    "";

  if (!apiKey) {
    throw new Error(
      "Chưa tìm thấy Google AI API Key. Vui lòng thiết lập biến GOOGLE_GENERATIVE_AI_API_KEY trong file .env và khởi động lại Next.js server."
    );
  }

  return createGoogleGenerativeAI({ apiKey });
}

export type AppCopilotMessage = {
  role: "user" | "assistant";
  content: string;
};

const AppCopilotResponseSchema = z.object({
  isOutOfScope: z
    .boolean()
    .optional()
    .describe(
      "true nếu câu hỏi hoàn toàn nằm ngoài phạm vi hỏi đáp, chẩn đoán hoặc nâng cấp ứng dụng quản lý đang mở"
    ),
  mode: z
    .enum(["answer", "propose_refine"])
    .describe(
      "'answer' nếu người dùng đang hỏi thông tin, tìm nguyên nhân lỗi hoặc chưa chốt sửa; 'propose_refine' nếu người dùng yêu cầu thêm/sửa/cập nhật cấu trúc ứng dụng và đã rõ hướng sửa"
    ),
  message: z
    .string()
    .describe(
      "Câu trả lời hoặc chẩn đoán lỗi ngắn gọn, dễ hiểu bằng tiếng Việt tự nhiên (không dùng thuật ngữ kỹ thuật phức tạp)"
    ),
  quickReplies: z
    .array(z.string())
    .max(4)
    .describe("2-4 gợi ý câu hỏi hoặc hành động tiếp theo ngắn gọn (1-6 từ)"),
  proposedChange: CopilotProposalSchema.optional(),
});

export type AppCopilotResponse = Omit<z.infer<typeof AppCopilotResponseSchema>, "proposedChange"> & {
  proposedChange?: CopilotProposal;
};

function copilotChangeMessage(error: unknown) {
  if (error instanceof CopilotChangeError || error instanceof BusinessRuleError) return error.message;
  if (error instanceof z.ZodError) {
    const field = error.issues[0]?.path.join(".");
    return `Đề xuất có cấu hình không hợp lệ${field ? ` tại “${field}”` : ""}. Vui lòng yêu cầu trợ lý tạo lại đề xuất.`;
  }
  return null;
}

const APP_COPILOT_DOMAIN_KEYWORDS = [
  "cột",
  "cot",
  "trường",
  "truong",
  "bảng",
  "bang",
  "dữ liệu",
  "du lieu",
  "trạng thái",
  "trang thai",
  "kanban",
  "dashboard",
  "form",
  "biểu mẫu",
  "bieu mau",
  "lỗi",
  "loi",
  "sai",
  "thiếu",
  "thieu",
  "thêm",
  "them",
  "sửa",
  "sua",
  "đổi",
  "doi",
  "xóa",
  "xoa",
  "ẩn",
  "an",
  "hiện",
  "hien",
  "hiển thị",
  "hien thi",
  "liên kết",
  "lien ket",
  "relation",
  "select",
  "vietqr",
  "chữ ký",
  "chu ky",
  "gps",
  "bản đồ",
  "ban do",
  "public",
  "app",
  "ứng dụng",
  "ung dung",
  "màu",
  "mau",
  "workflow",
  "quy trình",
  "quy trinh",
];

const OUT_OF_SCOPE_PATTERNS = [
  /\b(ăn cơm|an com|uống nước|uong nuoc|ngủ chưa|ngu chua|khỏe không|khoe khong)\b/i,
  /\b(bạn là ai|ban la ai|tên gì|ten gi|mấy tuổi|may tuoi)\b/i,
  /\b(thời tiết|thoi tiet|dự báo|du bao|trời mưa|troi mua|có lạnh|co lanh|nhiệt độ|nhiet do)\b/i,
  /\b(giá vàng|gia vang|xổ số|xo so|bóng đá|bong da|tỷ số|ty so|tin tức|tin tuc)\b/i,
  /\b(kể chuyện|ke chuyen|truyện cười|truyen cuoi|hát đi|hat di|làm thơ|lam tho)\b/i,
  /\b(mấy giờ|may gio|hôm nay ngày|hom nay ngay)\b/i,
  /^(xin chào|chào bạn|chào|hello|hi|hey|alo|test)$/i,
];

function getInstantAppOutOfScopeResponse(
  input: string
): AppCopilotResponse | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;

  if (APP_COPILOT_DOMAIN_KEYWORDS.some((kw) => normalized.includes(kw))) {
    return null;
  }

  if (!OUT_OF_SCOPE_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return null;
  }

  return {
    isOutOfScope: true,
    mode: "answer",
    message:
      "Mình là trợ lý AI chuyên kiểm tra lỗi và nâng cấp cấu trúc cho ứng dụng này, nên chưa hỗ trợ trò chuyện ngoài lề. Bạn cần mình kiểm tra hoặc chỉnh sửa gì cho app hiện tại không?",
    quickReplies: [
      "Kiểm tra cấu trúc các cột",
      "Thêm trường thông tin mới",
      "Thêm trạng thái Kanban",
      "Gợi ý tối ưu biểu mẫu",
    ],
  };
}

export async function sendAppCopilotMessageAction(
  appId: string,
  history: AppCopilotMessage[],
  latestInput: string
): Promise<{
  success: boolean;
  data?: AppCopilotResponse;
  error?: string;
}> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) {
      return {
        success: false,
        error:
          authCheck.error ||
          "Chỉ Chủ sở hữu (Owner) hoặc Quản trị viên (Admin) mới có quyền dùng trợ lý nâng cấp ứng dụng.",
      };
    }

    if (!latestInput || !latestInput.trim()) {
      return { success: false, error: "Vui lòng nhập câu hỏi hoặc yêu cầu." };
    }

    const aiLimitError = checkAiRateLimit(authCheck.userId ?? "");
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }

    const instantOutOfScope = getInstantAppOutOfScopeResponse(latestInput);
    if (instantOutOfScope) {
      return { success: true, data: instantOutOfScope };
    }

    const appRecord = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { spec: true, updatedAt: true },
    });

    if (!appRecord) {
      return { success: false, error: `Không tìm thấy ứng dụng ${appId}.` };
    }

    const currentSpec = AppSpecSchema.parse(appRecord.spec);

    const formattedHistory = history
      .map(
        (m) => `${m.role === "user" ? "Người dùng" : "Trợ lý AI"}: ${m.content}`
      )
      .join("\n");

    const systemPrompt = `Bạn là Trợ lý Kỹ thuật & BA của nền tảng GenLCDP đang hỗ trợ quản trị viên kiểm tra lỗi và nâng cấp ứng dụng "${currentSpec.appName}".

CẤU TRÚC HIỆN TẠI CỦA ỨNG DỤNG:
${JSON.stringify(
  {
    appName: currentSpec.appName,
    description: currentSpec.description,
    theme: currentSpec.theme,
    entities: currentSpec.entities,
    workflow: currentSpec.workflow,
    locale: currentSpec.locale,
    publicForm: currentSpec.publicForm,
  },
  null,
  2
)}

NGUYÊN TẮC BẮT BUỘC:
0. KIỂM TRA PHẠM VI: Nếu câu hỏi hoàn toàn không liên quan đến ứng dụng này hoặc thiết kế phần mềm (vd: thời tiết, tán gẫu, tin tức), đặt isOutOfScope = true, mode = "answer", không tạo proposedChange, từ chối khéo và gợi ý 3-4 câu hỏi liên quan đến app.
1. PHÂN BIỆT RÕ "HỎI / CHẨN ĐOÁN LỖI" VỚI "CHỐT SỬA":
   - Nếu người dùng đang HỎI hoặc BÁO LỖI (vd: "tại sao cột trạng thái lại hiện tên khách hàng?", "bảng hiện tại có những cột nào?", "kiểm tra giúp tôi..."):
     -> Đặt mode = "answer" (KHÔNG tạo proposedChange).
     -> Đọc kỹ AppSpec ở trên để tìm nguyên nhân thực sự (vd: cột bị gắn nhầm relation sang bảng khác, dùng nhầm component TextInput thay vì Select, thiếu options, displayInTable = false...).
     -> Giải thích rõ ràng bằng tiếng Việt dễ hiểu (không dùng thuật ngữ kỹ thuật như JSON, Zod, React), và gợi ý quickReplies như "Sửa lỗi này giúp tôi", "Xem các cột khác"...
   - Nếu người dùng YÊU CẦU SỬA / THÊM / CẬP NHẬT (hoặc bấm xác nhận sửa sau khi bạn vừa chẩn đoán):
     -> Đặt mode = "propose_refine" và trả về proposedChange với title, summary tiếng Việt và operations. Dùng lời đề xuất ở thì tương lai, chỉ hệ thống mới báo đã cập nhật sau khi lưu.
2. Mỗi operation có changesJson là chuỗi chứa một JSON object, không có Markdown. Chỉ gửi các thuộc tính cần đổi, giữ nguyên mã bảng/trường hiện có. Có tối đa 20 thao tác. Dùng mode = "answer" để hỏi lại nếu chưa rõ, hoặc giải thích nếu yêu cầu vượt phạm vi các thao tác sau:
   - update_app: sửa appName, description, theme, locale, workflow hoặc publicForm. Locale và workflow phải đầy đủ khi thay thế, riêng publicForm chỉ gửi thuộc tính cần đổi và có thể tắt chia sẻ.
   - add_entity: changesJson là metadata đầy đủ của bảng mới với entityName PascalCase, tableName snake_case, displayName và fields.
   - update_entity: chỉ định entityName hiện có, hỗ trợ displayName, business, printTemplate, booking, groupAccess.
   - add_field: chỉ định entityName hiện có, changesJson chứa fieldName snake_case, label, dataType, component và cấu hình mới.
   - update_field: chỉ định entityName và fieldName hiện có ở cấp operation. changesJson chỉ chứa thuộc tính cần sửa, không lặp lại fieldName ở cấp ngoài của JSON. Vẫn giữ fieldName của từng cột trong lineItems.columns. Dùng null để bỏ một thuộc tính tùy chọn, ví dụ relation khi chuyển sang Select có options. Select/MultiSelect không có relation cần options với value khác nhau, không trống. Bỏ trường, đổi mã trường và đổi mã bảng chưa được hỗ trợ.
   - rename_options: chỉ định entityName và fieldName hiện có. Khi đổi tên hiển thị của lựa chọn, changesJson ánh xạ mã value hiện có sang nhãn mới, ví dụ {"present":"Đi học","late":"Đi muộn"}. Giữ mọi mã và các lựa chọn còn lại. Chỉ thay danh sách options bằng update_field khi người dùng yêu cầu thêm/bỏ lựa chọn hoặc đổi mã rõ ràng.
3. Trường mới mặc định riêng tư. Với các trường hiện có, chỉ cho phép tắt công khai bằng isPublic: false hoặc isInternalOnly: true.
4. Để tự điền đơn giá khi nhân viên chọn sản phẩm trong bảng dòng hàng hiện có, giữ nguyên mã bảng, trường và tất cả cột. Dùng update_field để gửi lại đầy đủ lineItems và đặt isPublic: false. Trên cột đơn giá kiểu currency hoặc number, khai báo valueFrom: {"relationColumn":"product_id","sourceField":"sale_price"}, dùng đúng mã cột liên kết cùng dòng và mã trường giá trong bảng sản phẩm thực tế. Cột đơn giá tự điền không có formula. Giữ công thức nhân số lượng với đơn giá ở cột thành tiền. Nếu chưa xác định được trường giá hoặc cột liên kết, hỏi lại. Công thức chỉ hỗ trợ value, add, subtract, multiply, divide.
5. Dùng đúng tên component trong danh sách: ${FieldSchema.shape.component.options.join(", ")}. Khi tạo trường hoặc bảng mới, chọn component mặc định theo dataType: ${JSON.stringify(DEFAULT_FIELD_COMPONENTS)}. Trường string có relation hoặc options dùng Select. Phiếu nhập nhiều mặt hàng có thể dùng trường line_items với component LineItems và cấu hình lineItems.columns. Mỗi cột con chỉ cần kiểu string, number hoặc currency và không có component riêng.

LỊCH SỬ HỘI THOẠI:
${formattedHistory || "(Bắt đầu cuộc trò chuyện)"}

TIN NHẮN MỚI CỦA NGƯỜI DÙNG:
"${latestInput.trim()}"
`;

    const google = getGoogleAI();
    const { object } = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: AppCopilotResponseSchema,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(60_000),
      prompt: systemPrompt,
    });

    const { proposedChange, ...answer } = object;
    if (answer.isOutOfScope || answer.mode === "answer") return { success: true, data: answer };
    if (!proposedChange) {
      return { success: false, error: "Trợ lý chưa tạo được đề xuất. Vui lòng mô tả thay đổi cụ thể hơn." };
    }
    const approval = CopilotApprovalSchema.parse({
      baseUpdatedAt: appRecord.updatedAt.toISOString(),
      operations: proposedChange.operations,
    });
    const { spec, preview } = prepareCopilotChanges(currentSpec, approval.operations);
    assertBusinessConfig(spec);
    return {
      success: true,
      data: {
        ...answer,
        message: "Mình đã chuẩn bị đề xuất bên dưới. Bạn có thể xem chi tiết trước khi áp dụng.",
        proposedChange: { title: proposedChange.title, summary: proposedChange.summary, approval, preview },
      },
    };
  } catch (error: unknown) {
    const changeMessage = copilotChangeMessage(error);
    if (changeMessage) return { success: false, error: changeMessage };
    console.error("sendAppCopilotMessageAction error:", error);
    const rawMsg = error instanceof Error ? error.message : "";
    const errName = error instanceof Error ? error.name : "";

    if (
      errName === "TimeoutError" ||
      errName === "AbortError" ||
      rawMsg.toLowerCase().includes("timeout") ||
      rawMsg.toLowerCase().includes("abort") ||
      rawMsg.includes("high demand")
    ) {
      return {
        success: false,
        error:
          "⏱ Yêu cầu xử lý quá thời gian cho phép (60 giây). Vui lòng thử gửi lại.",
      };
    }

    if (
      rawMsg.includes("429") ||
      rawMsg.toLowerCase().includes("resource_exhausted") ||
      rawMsg.toLowerCase().includes("quota") ||
      rawMsg.toLowerCase().includes("rate limit")
    ) {
      return {
        success: false,
        error:
          "🚫 Đã đạt giới hạn lượt gọi AI (quota). Vui lòng đợi khoảng 1 phút rồi thử lại.",
      };
    }

    return {
      success: false,
      error: "Không thể xử lý yêu cầu hội thoại. Vui lòng thử lại.",
    };
  }
}

export async function applyAppCopilotChangeAction(appId: string, approvalInput: unknown) {
  const staleMessage = "Cấu hình ứng dụng vừa thay đổi. Hãy gửi lại yêu cầu cho trợ lý để tạo đề xuất mới.";
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) return { success: false, error: authCheck.error };

    const approval = CopilotApprovalSchema.safeParse(approvalInput);
    if (!approval.success) {
      return { success: false, error: "Đề xuất không hợp lệ. Vui lòng yêu cầu trợ lý tạo lại đề xuất." };
    }

    const result = await prisma.$transaction(async (db) => {
      const app = await db.appDefinition.findUnique({ where: { appId } });
      if (!app) return { success: false, error: "Không tìm thấy ứng dụng." };
      if (app.updatedAt.toISOString() !== approval.data.baseUpdatedAt) {
        return { success: false, error: staleMessage };
      }

      const current = AppSpecSchema.parse(app.spec);
      const { spec } = prepareCopilotChanges(current, approval.data.operations);
      assertBusinessConfig(spec);
      const records = await db.appDataRecord.findMany({
        where: { appId, entityName: { notIn: SYSTEM_ENTITIES } },
        select: { entityName: true, data: true },
      });
      const issues = findBreakingChanges(current, spec, records as ExistingRecord[]);
      if (issues.length > 0) {
        return { success: false, error: `Không áp dụng thay đổi vì ảnh hưởng dữ liệu đang có: ${issues.join("; ")}.` };
      }

      const summary = "Cập nhật cấu trúc ứng dụng từ đề xuất của trợ lý AI";
      await db.appDefinition.update({
        where: { appId, updatedAt: app.updatedAt },
        data: {
          appName: spec.appName,
          description: spec.description || null,
          spec: spec as Prisma.InputJsonValue,
        },
      });
      await saveSpecSnapshot(appId, app.spec, summary, db);
      await db.appDataRecord.create({
        data: {
          appId,
          entityName: "__system_audit",
          data: {
            action: "REFINE_SCHEMA",
            targetEntity: "__app_schema",
            details: `Đã áp dụng ${approval.data.operations.length} thao tác.`,
            summary,
            timestamp: new Date().toISOString(),
            actorRole: authCheck.role ?? "ADMIN",
          },
        },
      });
      return { success: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (result.success) revalidatePath(`/app/${appId}`);
    return result;
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2025", "P2034"].includes(error.code)) {
      return { success: false, error: staleMessage };
    }
    const changeMessage = copilotChangeMessage(error);
    if (changeMessage) return { success: false, error: changeMessage };
    console.error("applyAppCopilotChangeAction error:", error);
    return { success: false, error: "Không thể lưu thay đổi. Vui lòng thử lại." };
  }
}

