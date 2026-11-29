"use server";

import { requireAppRole } from "@/server/security/rbac";
import { checkAiRateLimit } from "@/server/security/rateLimiter";

import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  AppSpecSchema,
  FormUxAdviceSchema,
  type AppSpec,
  type FormUxAdvice,
} from "@/lib/schemas/appSpecSchema";

export type FormUxAdviceActionResult = {
  success: boolean;
  advice?: FormUxAdvice;
  error?: string;
};

function getGoogleAI() {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    "";

  if (!apiKey) {
    throw new Error(
      "Chưa tìm thấy Google AI API Key. Vui lòng thiết lập biến GOOGLE_GENERATIVE_AI_API_KEY trong file .env."
    );
  }

  return createGoogleGenerativeAI({ apiKey });
}

export async function generateFormUxAdviceAction(
  appSpec: AppSpec
): Promise<FormUxAdviceActionResult> {
  try {
    const parsedSpec = AppSpecSchema.parse(appSpec);
    const authCheck = await requireAppRole(parsedSpec.appId, "ADMIN");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }
    const aiLimitError = checkAiRateLimit(authCheck.userId ?? "");
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }
    const google = getGoogleAI();
    const { object: advice } = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: FormUxAdviceSchema,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(60_000),
      prompt: `Bạn là chuyên gia tối ưu trải nghiệm biểu mẫu cho ứng dụng quản trị "${parsedSpec.appName}".

Phân tích AppSpec hiện tại dưới đây và đề xuất cách tổ chức form dễ hiểu, nhanh nhập và phù hợp nghiệp vụ.

${JSON.stringify(parsedSpec, null, 2)}

Yêu cầu bắt buộc:
- Viết toàn bộ title, description, label và placeholder bằng tiếng Việt tự nhiên.
- sections dùng để gom nhóm các fieldName hiện có, fieldOrder là thứ tự fieldName sau khi tối ưu.
- fieldUpdates chỉ được dùng fieldName đang tồn tại trong AppSpec.
- Giữ nguyên tuyệt đối mọi fieldName, entityName và appId. Không đổi tên hoặc xóa field.
- Chỉ đề xuất label, placeholder và validation. Không sinh TSX, SQL hoặc mã nguồn.
- Nếu không cần thay đổi validation, có thể bỏ qua thuộc tính validation.
`,
    });

    return { success: true, advice };
  } catch (error: unknown) {
    console.error("generateFormUxAdviceAction error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Không thể phân tích trải nghiệm biểu mẫu lúc này",
    };
  }
}
