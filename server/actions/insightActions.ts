"use server";

import { requireAppRole } from "@/server/security/rbac";
import { checkAiRateLimit } from "@/server/security/rateLimiter";

import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  NarrativeInsight,
  NarrativeInsightSchema,
} from "@/lib/schemas/appSpecSchema";

export type InsightAggregates = Record<string, unknown>;

export type NarrativeInsightActionResult = {
  success: boolean;
  insight?: NarrativeInsight;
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

export async function generateNarrativeInsightAction(
  appId: string,
  appName: string,
  aggregates: InsightAggregates
): Promise<NarrativeInsightActionResult> {
  try {
    if (!appId?.trim()) {
      return { success: false, error: "Thiếu mã ứng dụng để phân tích" };
    }
    const authCheck = await requireAppRole(appId, "VIEWER");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }
    const aiLimitError = checkAiRateLimit(authCheck.userId ?? "");
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }
    if (!appName?.trim()) {
      return { success: false, error: "Thiếu tên ứng dụng để phân tích" };
    }

    if (!aggregates || typeof aggregates !== "object") {
      return { success: false, error: "Chưa có số liệu tổng hợp để phân tích" };
    }

    const google = getGoogleAI();
    const { object: insight } = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: NarrativeInsightSchema,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(60_000),
      prompt: `Bạn là chuyên gia phân tích dữ liệu cho ứng dụng quản trị "${appName}".

Hãy viết nhận xét bằng tiếng Việt tự nhiên, ngắn gọn và có thể hành động dựa trên các số liệu tổng hợp bên dưới.
Các số liệu này đã được tính trước từ records. Chỉ sử dụng thông tin được cung cấp, không suy đoán dữ liệu ngoài phạm vi.
Không viết SQL, không yêu cầu truy cập database và không đề cập đến quy trình kỹ thuật.

SỐ LIỆU TỔNG HỢP:
${JSON.stringify(aggregates, null, 2)}

Yêu cầu nội dung:
- summary là tóm tắt 1-3 câu cho người quản trị.
- trends là các xu hướng nổi bật, mỗi phần tử là một câu ngắn.
- anomalies là các điểm bất thường hoặc rủi ro có thể quan sát từ số liệu. Trả về mảng rỗng nếu chưa đủ bằng chứng.
- recommendations là các gợi ý hành động cụ thể, thực tế và bằng tiếng Việt.
`,
    });

    return { success: true, insight };
  } catch (error: unknown) {
    console.error("generateNarrativeInsightAction error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Không thể phân tích xu hướng lúc này",
    };
  }
}
