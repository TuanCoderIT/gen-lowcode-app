"use server";

import { hideAllFieldsFromPublic } from "@/lib/public-form/publicForm";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateAppSpecText } from "@/lib/ai/generateAppSpec";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { Prisma } from "@prisma/client";
import { generateMockDataAction } from "@/server/actions/aiActions";
import { type AppSpec } from "@/lib/schemas/appSpecSchema";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";
import { APP_CREATION_FORBIDDEN, getHomeAccess } from "@/server/security/homeAccess";
import { checkAiRateLimit } from "@/server/security/rateLimiter";

type DemoScenarioResult = {
  success: boolean;
  appId?: string;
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

function addDefaultWorkflow(appSpec: AppSpec): AppSpec {
  if (appSpec.workflow) return appSpec;

  const entity = appSpec.entities.find((candidate) =>
    candidate.fields.some(
      (field) => field.component === "Select" && field.options?.length
    )
  );
  const statusField = entity?.fields.find(
    (field) => field.component === "Select" && field.options?.length
  );

  if (!statusField?.options?.length) return appSpec;

  return {
    ...appSpec,
    workflow: {
      statusField: statusField.fieldName,
      transitions: statusField.options.slice(0, -1).map((option, index) => ({
        from: option.value,
        to: statusField.options?.[index + 1]?.value || option.value,
        conditionNote: "Chuyển theo trình tự của kịch bản demo.",
      })),
    },
  };
}

export async function createDemoScenarioAction(
  input: string | FormData
): Promise<DemoScenarioResult> {
  try {
    const prompt =
      typeof input === "string" ? input : String(input.get("prompt") || "");
    if (!prompt.trim()) {
      return { success: false, error: "Vui lòng nhập mô tả kịch bản demo." };
    }

    const session = await auth();
    const ownerId = session?.user?.id;
    if (!ownerId) {
      return { success: false, error: "Vui lòng đăng nhập để tạo ứng dụng." };
    }

    const access = await getHomeAccess(ownerId);
    if (!access || access.appDestination) return { success: false, error: APP_CREATION_FORBIDDEN };

    const aiLimitError = checkAiRateLimit(ownerId);
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }

    const google = getGoogleAI();
    const appSpecResult = await generateAppSpecText({
      model: google("gemini-3.5-flash-lite"),
      timeoutMs: 60_000,
      prompt: `Tạo một Application Specification hoàn chỉnh cho kịch bản demo sau:
"${prompt}"

Yêu cầu bắt buộc:
- Dùng tên app, entity và field bằng tiếng Việt tự nhiên.
- Chọn theme phù hợp trong blue, emerald, violet, amber, rose.
- Nếu có field Select trạng thái, tạo workflow với các transition hợp lệ.
- Cấu hình locale tiếng Việt, VND, Asia/Ho_Chi_Minh và DD/MM/YYYY.
- Cấu hình publicForm với thankYouMessage ngắn gọn bằng tiếng Việt.
- Tạo đủ field number/currency, date và Select để Dashboard/Kanban có dữ liệu trình diễn.
- Giữ fieldName dạng snake_case.
`,
    });

    const appSpec = hideAllFieldsFromPublic(addDefaultWorkflow(appSpecResult));
    let targetAppId = appSpec.appId;
    const existing = await prisma.appDefinition.findUnique({
      where: { appId: targetAppId },
    });
    if (existing) targetAppId = `${targetAppId}_${Date.now().toString(36)}`;
    appSpec.appId = targetAppId;

    await prisma.appDefinition.create({
      data: {
        appId: targetAppId,
        appName: appSpec.appName,
        description: appSpec.description || null,
        spec: appSpec as unknown as Prisma.InputJsonValue,
        ownerId: ownerId || null,
      },
    });

    if (ownerId) {
      await prisma.appMember.upsert({
        where: {
          app_user_unique: {
            appId: targetAppId,
            userId: ownerId,
          },
        },
        update: { role: "OWNER" },
        create: {
          appId: targetAppId,
          userId: ownerId,
          role: "OWNER",
        },
      });
    }

    const firstEntity = appSpec.entities[0];
    if (!firstEntity) {
      return { success: false, appId: targetAppId, error: "Ứng dụng chưa có entity để sinh dữ liệu." };
    }

    const mockResult = await generateMockDataAction(
      targetAppId,
      firstEntity.entityName,
      12
    );
    if (!mockResult.success) {
      return {
        success: false,
        appId: targetAppId,
        error: mockResult.error || "Không thể sinh dữ liệu demo.",
      };
    }

    revalidatePath("/");
    revalidatePath(`/app/${targetAppId}`);
    if (typeof input !== "string") redirect(`/app/${targetAppId}`);
    return { success: true, appId: targetAppId };
  } catch (error: unknown) {
    console.error("createDemoScenarioAction error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Không thể tạo kịch bản demo lúc này.",
    };
  }
}

export async function createDemoScenarioFormAction(
  formData: FormData
): Promise<void> {
  await createDemoScenarioAction(formData);
}
