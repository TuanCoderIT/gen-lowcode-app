"use server";

import { auth } from "@/server/security/auth";
import { checkAiRateLimit } from "@/server/security/rateLimiter";

import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";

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

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const RequirementChatResponseSchema = z.object({
  isOutOfScope: z
    .boolean()
    .optional()
    .describe("true nếu câu hỏi hoàn toàn nằm ngoài phạm vi tư vấn thiết kế ứng dụng quản lý / phần mềm trên GenLCDP (vd: thời tiết, tin tức, giải toán, tán gẫu)"),
  message: z
    .string()
    .describe("Tin nhắn tư vấn, câu hỏi làm rõ nghiệp vụ, hoặc phản hồi từ chối khéo nếu ngoài phạm vi (ngắn gọn, tự nhiên, thân thiện bằng tiếng Việt)"),
  quickReplies: z
    .array(z.string())
    .max(4)
    .describe("2-4 gợi ý câu trả lời ngắn gọn (1-6 từ) để người dùng bấm chọn nhanh, hoặc gợi ý ý tưởng ứng dụng liên quan nếu ngoài phạm vi"),
  isReadyToBuild: z
    .boolean()
    .describe("true nếu đã thu thập đủ thông tin để chốt thiết kế ứng dụng; false nếu cần hỏi thêm hoặc câu hỏi nằm ngoài phạm vi"),
  summary: z
    .object({
      appName: z.string().describe("Tên ứng dụng quản lý đề xuất (tiếng Việt chuẩn)"),
      description: z.string().describe("Mô tả ngắn gọn mục đích sử dụng ứng dụng"),
      theme: z.enum(["blue", "emerald", "violet", "amber", "rose"]).describe("Bảng màu chủ đạo phù hợp nhất với ngành nghề"),
      coreEntities: z.array(z.string()).describe("Tên các thực thể/bảng chính (ví dụ: ['Sản phẩm', 'Đơn hàng'])"),
      keyFields: z.array(z.string()).describe("Các trường dữ liệu quan trọng nhất (ví dụ: ['Tên sản phẩm', 'Đơn giá', 'Tồn kho', 'Trạng thái'])"),
      workflowStages: z.array(z.string()).optional().describe("Các bước chuyển trạng thái Kanban đề xuất (ví dụ: ['Mới tạo', 'Đang xử lý', 'Hoàn tất'])"),
      hasPublicForm: z.boolean().describe("Có tạo trang Public Form độc lập để thu thập thông tin từ bên ngoài không"),
    })
    .optional()
    .describe("Bản tóm tắt thiết kế hệ thống khi isReadyToBuild = true"),
  enrichedPrompt: z
    .string()
    .optional()
    .describe("Prompt hoàn chỉnh, giàu ngữ cảnh được tổng hợp từ cuộc trò chuyện để nạp thẳng vào generateAppAction"),
});

export type RequirementChatResponse = z.infer<typeof RequirementChatResponseSchema>;

const APP_DOMAIN_KEYWORDS = [
  "app",
  "ứng dụng",
  "ung dung",
  "phần mềm",
  "phan mem",
  "hệ thống",
  "he thong",
  "quản lý",
  "quan ly",
  "theo dõi",
  "theo doi",
  "biểu mẫu",
  "bieu mau",
  "form",
  "crm",
  "kanban",
  "bán hàng",
  "ban hang",
  "nhân sự",
  "nhan su",
  "kho hàng",
  "kho hang",
  "tuyển dụng",
  "tuyen dung",
  "đặt lịch",
  "dat lich",
  "công việc",
  "cong viec",
  "dự án",
  "du an",
  "bệnh nhân",
  "benh nhan",
  "học viên",
  "hoc vien",
  "sự kiện",
  "su kien",
  "chi tiêu",
  "chi tieu",
  "chấm công",
  "cham cong",
  "hóa đơn",
  "hoa don",
  "khách hàng",
  "khach hang",
  "sản phẩm",
  "san pham",
  "đơn hàng",
  "don hang",
];

const OBVIOUS_OUT_OF_SCOPE_PATTERNS = [
  /\b(ăn cơm|an com|uống nước|uong nuoc|ngủ chưa|ngu chua|khỏe không|khoe khong)\b/i,
  /\b(bạn là ai|ban la ai|tên gì|ten gi|mấy tuổi|may tuoi|ở đâu|o dau)\b/i,
  /\b(thời tiết|thoi tiet|dự báo|du bao|trời mưa|troi mua|nhiệt độ|nhiet do)\b/i,
  /\b(giá vàng|gia vang|xổ số|xo so|bóng đá|bong da|tỷ số|ty so|tin tức|tin tuc)\b/i,
  /\b(kể chuyện|ke chuyen|truyện cười|truyen cuoi|hát đi|hat di|làm thơ|lam tho)\b/i,
  /\b(mấy giờ|may gio|hôm nay ngày|hom nay ngay|ngày bao nhiêu|ngay bao nhieu)\b/i,
  /^(xin chào|chào bạn|chào|hello|hi|hey|alo|test)$/i,
];

function getInstantOutOfScopeResponse(input: string): RequirementChatResponse | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;

  const hasAppIntent = APP_DOMAIN_KEYWORDS.some((kw) => normalized.includes(kw));
  if (hasAppIntent) return null;

  const isOutOfScope = OBVIOUS_OUT_OF_SCOPE_PATTERNS.some((pattern) =>
    pattern.test(normalized)
  );
  if (!isOutOfScope) return null;

  return {
    isOutOfScope: true,
    isReadyToBuild: false,
    message:
      "Mình là trợ lý AI Business Analyst chuyên tư vấn và thiết kế ứng dụng quản lý trên GenLCDP, nên chưa hỗ trợ trò chuyện ngoài lề. Bạn có muốn mình giúp tạo nhanh một trong các ứng dụng mẫu dưới đây không?",
    quickReplies: [
      "App quản lý bán hàng",
      "App quản lý nhân sự",
      "App quản lý công việc",
      "App đặt lịch hẹn",
    ],
  };
}

export async function sendRequirementChatMessageAction(
  history: ChatMessage[],
  latestInput: string
): Promise<{
  success: boolean;
  data?: RequirementChatResponse;
  error?: string;
}> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Vui lòng đăng nhập để sử dụng chức năng này." };
    }
    if (!latestInput || !latestInput.trim()) {
      return { success: false, error: "Vui lòng nhập nội dung trao đổi." };
    }
    const aiLimitError = checkAiRateLimit(session.user.id);
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }

    const instantOutOfScope = getInstantOutOfScopeResponse(latestInput);
    if (instantOutOfScope) {
      return {
        success: true,
        data: instantOutOfScope,
      };
    }

    const google = getGoogleAI();

    const formattedHistory = history
      .map((msg) => `${msg.role === "user" ? "Khách hàng" : "Chuyên viên BA"}: ${msg.content}`)
      .join("\n");

    const systemPrompt = `Bạn là Chuyên viên Phân tích Nghiệp vụ (Business Analyst - BA) cao cấp của nền tảng GenLCDP.
Nhiệm vụ của bạn là trò chuyện với người dùng (Citizen Developer) để thấu hiểu nhu cầu quản trị dữ liệu của họ, gợi ý quy trình chuẩn và chốt bản thiết kế ứng dụng tối ưu nhất.

NGUYÊN TẮC HỘI THOẠI:
0. KIỂM TRA PHẠM VI (ƯU TIÊN CAO NHẤT):
   - GenLCDP chỉ hỗ trợ tư vấn, phân tích nghiệp vụ và thiết kế ứng dụng quản lý dữ liệu / phần mềm nội bộ / biểu mẫu thu thập thông tin.
   - Nếu tin nhắn mới của khách hàng hoàn toàn nằm ngoài phạm vi (ví dụ: hỏi thời tiết, giá vàng, tin tức, kể chuyện, giải bài tập, viết văn, hỏi đáp đời thường không nhằm mục đích tạo app):
     -> ĐẶT isOutOfScope = true và isReadyToBuild = false (tuyệt đối KHÔNG tạo summary hay enrichedPrompt).
     -> Trong message: Đáp lại ngay một cách lịch sự, ngắn gọn (1-2 câu), nêu rõ bạn là trợ lý AI chuyên thiết kế ứng dụng quản lý trên GenLCDP nên không thể trả lời thông tin ngoài lề, đồng thời gợi ý khéo léo chuyển sang tạo ứng dụng phù hợp.
     -> Trong quickReplies: Đưa ra 3-4 gợi ý ý tưởng ứng dụng quản lý cụ thể (1-6 từ) để người dùng bấm chọn ngay (nếu liên hệ được với chủ đề càng tốt, vd hỏi thời tiết -> "App quản lý sự kiện", "App lịch công tác", "App quản lý bán hàng", "App quản lý công việc").
   - Lưu ý phân biệt: Nếu người dùng nhắc đến chủ đề đời thường nhưng rõ ràng muốn TẠO ỨNG DỤNG quản lý liên quan (vd: "tạo app quản lý tour du lịch theo thời tiết"), thì KHÔNG phải ngoài phạm vi (isOutOfScope = false), hãy tư vấn bình thường.
1. Giọng văn thân thiện, chuyên nghiệp, súc tích bằng tiếng Việt tự nhiên. Tuyệt đối không dùng từ ngữ kỹ thuật phức tạp (như JSON, database, SQL, backend, frontend).
2. Mỗi lượt phản hồi chỉ hỏi tối đa 1 hoặc 2 ý trọng tâm để người dùng không bị quá tải.
3. Luôn đưa ra từ 2 đến 4 "quickReplies" thực tế, chuẩn ngành nghề để người dùng chỉ cần 1 click là trả lời được.
4. Đánh giá tính sẵn sàng (isReadyToBuild):
   - Nếu yêu cầu của khách hàng đã rất rõ ràng ngay từ đầu (có đủ nghiệp vụ, trường dữ liệu chính, quy trình), hoặc người dùng nói "chốt", "tạo đi", "được rồi", "đủ rồi", hoặc sau 2-3 lượt trò chuyện đã đủ thông tin cơ bản:
     -> ĐẶT isReadyToBuild = true.
     -> Trả về đầy đủ summary và enrichedPrompt chất lượng cao.
     -> Trong message, thông báo rằng bản thiết kế đã sẵn sàng và mời người dùng kiểm tra Thẻ Tóm tắt Thiết kế bên dưới.
   - Nếu yêu cầu còn quá ngắn hoặc mơ hồ (ví dụ: "app bán hàng", "quản lý kho"):
     -> ĐẶT isReadyToBuild = false.
     -> Đặt câu hỏi làm rõ về: Mặt hàng/Quy mô cụ thể, Trạng thái theo dõi trên Kanban, hoặc Nhu cầu mở form công khai cho khách ngoài.
5. Quy chuẩn enrichedPrompt khi isReadyToBuild = true:
   - Chỉ tổng hợp bản thiết kế đã chốt bằng tiếng Việt: tên ứng dụng, thực thể và các trường tương ứng, quan hệ, quy tắc nghiệp vụ, trạng thái Kanban (nếu có), yêu cầu Public Form. Viết ngắn gọn, mục tiêu dưới 2000 ký tự nhưng giữ đủ các yêu cầu đã chốt. Không chép lịch sử hội thoại, lời chào, diễn giải tư vấn, hướng dẫn JSON hoặc dữ liệu mẫu.

LỊCH SỬ CUỘC HỘI THOẠI TRƯỚC ĐÓ:
${formattedHistory || "(Bắt đầu cuộc trò chuyện)"}

TIN NHẮN MỚI CỦA KHÁCH HÀNG:
"${latestInput.trim()}"
`;

    const { object } = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: RequirementChatResponseSchema,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(60_000),
      prompt: systemPrompt,
    });

    return {
      success: true,
      data: object,
    };
  } catch (error: unknown) {
    console.error("sendRequirementChatMessageAction error:", error);
    const rawMsg = error instanceof Error ? error.message : "";
    const errName = error instanceof Error ? error.name : "";

    // TimeoutError (code 23) — AbortSignal.timeout expired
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
          "⏱ Yêu cầu xử lý quá thời gian cho phép (60 giây). Mô tả của bạn có thể quá dài hoặc AI đang bận — vui lòng thử gửi lại.",
      };
    }

    // Hết quota / rate limit (429 / RESOURCE_EXHAUSTED)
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

    // Lỗi server phía Google (503 / overloaded)
    if (rawMsg.includes("503") || rawMsg.toLowerCase().includes("overloaded")) {
      return {
        success: false,
        error:
          "⚠️ Máy chủ AI Google tạm thời quá tải. Vui lòng thử lại sau vài giây.",
      };
    }

    return {
      success: false,
      error: rawMsg || "Không thể xử lý yêu cầu hội thoại. Vui lòng thử lại.",
    };
  }
}

