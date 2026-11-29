"use server";

import { requireAppRole } from "@/server/security/rbac";
import { checkAiRateLimit } from "@/server/security/rateLimiter";

import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  AppSpec,
  AppSpecSchema,
  SchemaAdviceItem,
  SchemaAdviceSchema,
} from "@/lib/schemas/appSpecSchema";

export type SchemaAdviceActionResult = {
  success: boolean;
  suggestions?: SchemaAdviceItem[];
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

export async function generateSchemaAdviceAction(
  appSpec: AppSpec
): Promise<SchemaAdviceActionResult> {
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

    const { object } = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: SchemaAdviceSchema,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(60_000),
      prompt: `Bạn là cố vấn thiết kế schema cho ứng dụng quản trị "${parsedSpec.appName}".

Hãy xem Application Specification hiện tại dưới đây và đề xuất các cải tiến có thể áp dụng an toàn.

${JSON.stringify(parsedSpec, null, 2)}

Yêu cầu bắt buộc:
- Viết title, reason và instructionPrompt bằng tiếng Việt tự nhiên.
- Chỉ đề xuất thay đổi metadata như label, validation, field mới, displayInTable hoặc layout.
- Giữ nguyên tuyệt đối appId, entityName và mọi fieldName hiện có.
- targetFieldName phải là fieldName hiện có, hoặc dùng chuỗi rỗng khi đề xuất field mới ở cấp entity.
- instructionPrompt phải là một yêu cầu rõ ràng có thể truyền trực tiếp cho refineAppAction.
- Không đề xuất mã nguồn, SQL, truy vấn database hoặc thay đổi cấu trúc bảng.
- Trả về tối đa 6 đề xuất có tác động thực tế.
`,
    });

    return { success: true, suggestions: object.suggestions };
  } catch (error: unknown) {
    console.error("generateSchemaAdviceAction error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Không thể tạo đề xuất schema lúc này",
    };
  }
}
