"use server";

import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { checkAiRateLimit } from "@/server/security/rateLimiter";
import { AppSpec, AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { sanitizeAppSpecStructure } from "@/lib/relations/relationUtils";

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
  proposedChange: z
    .object({
      title: z
        .string()
        .describe("Tiêu đề ngắn gọn của thay đổi đề xuất (tiếng Việt)"),
      summary: z
        .string()
        .describe("Mô tả rõ sẽ thêm/sửa gì trên bảng hoặc biểu mẫu"),
      affectedFields: z
        .array(z.string())
        .describe("Tên các cột/trường sẽ bị tác động"),
      refineInstruction: z
        .string()
        .describe(
          "Câu lệnh chi tiết, chuẩn xác bằng tiếng Việt để truyền vào refineAppAction khi người dùng bấm Áp dụng"
        ),
    })
    .optional()
    .describe("Chỉ trả về khi mode === 'propose_refine'"),
});

export type AppCopilotResponse = z.infer<typeof AppCopilotResponseSchema>;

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
      select: { spec: true },
    });

    if (!appRecord) {
      return { success: false, error: `Không tìm thấy ứng dụng ${appId}.` };
    }

    const currentSpec = sanitizeAppSpecStructure(
      AppSpecSchema.parse(appRecord.spec) as AppSpec
    );

    const compactEntities = currentSpec.entities.map((ent) => ({
      entityName: ent.entityName,
      displayName: ent.displayName,
      fields: ent.fields.map((f) => ({
        fieldName: f.fieldName,
        label: f.label,
        dataType: f.dataType,
        component: f.component,
        required: f.required,
        displayInTable: f.displayInTable,
        isPublic: f.isPublic,
        options: f.options,
        relation: f.relation,
      })),
    }));

    const formattedHistory = history
      .map(
        (m) => `${m.role === "user" ? "Người dùng" : "Trợ lý AI"}: ${m.content}`
      )
      .join("\n");

    const systemPrompt = `Bạn là Trợ lý Kỹ thuật & BA của nền tảng GenLCDP đang hỗ trợ quản trị viên kiểm tra lỗi và nâng cấp ứng dụng "${currentSpec.appName}".

CẤU TRÚC HIỆN TẠI CỦA ỨNG DỤNG (AppSpec rút gọn):
${JSON.stringify(
  {
    appName: currentSpec.appName,
    description: currentSpec.description,
    theme: currentSpec.theme,
    entities: compactEntities,
    workflow: currentSpec.workflow,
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
     -> Đặt mode = "propose_refine" và trả về đầy đủ proposedChange.
     -> Lưu ý QUAN TRỌNG trong refineInstruction: hướng dẫn sửa trực tiếp trên field hiện có (giữ nguyên fieldName cũ, gỡ relation nếu gắn nhầm, đổi component/options đúng), KHÔNG tạo thêm cột dư thừa trùng lặp.
2. Giọng văn thân thiện, ngắn gọn, đi thẳng vào vấn đề.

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

    return { success: true, data: object };
  } catch (error: unknown) {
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
      error: rawMsg || "Không thể xử lý yêu cầu hội thoại. Vui lòng thử lại.",
    };
  }
}

