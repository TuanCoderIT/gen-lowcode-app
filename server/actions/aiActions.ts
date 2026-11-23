"use server";

import { revalidatePath } from "next/cache";
import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/server/security/auth";
import {
  AppSpecSchema,
  AppSpec,
  EntitySpec,
  FieldSpec,
} from "@/lib/schemas/appSpecSchema";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";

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

export async function createAppFromTemplateAction(templateSpec: AppSpec): Promise<{
  success: boolean;
  app?: {
    id: string;
    appId: string;
    appName: string;
    description: string | null;
    spec: unknown;
  };
  error?: string;
}> {
  try {
    const appSpec = AppSpecSchema.parse(templateSpec);
    let targetAppId = appSpec.appId;
    const existing = await prisma.appDefinition.findUnique({
      where: { appId: targetAppId },
    });

    if (existing) {
      targetAppId = `${targetAppId}_${Date.now().toString(36)}`;
      appSpec.appId = targetAppId;
    }

    const session = await auth();
    let ownerId = session?.user?.id;
    if (!ownerId) {
      const fallbackAdmin = await prisma.user.findFirst({
        where: { platformRole: "SUPER_ADMIN" },
      });
      ownerId = fallbackAdmin?.id;
    }

    const savedApp = await prisma.appDefinition.create({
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

    revalidatePath("/");
    return { success: true, app: savedApp };
  } catch (error: unknown) {
    console.error("createAppFromTemplateAction error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Không thể tạo ứng dụng từ mẫu",
    };
  }
}

export async function generateAppAction(prompt: string): Promise<{
  success: boolean;
  app?: {
    id: string;
    appId: string;
    appName: string;
    description: string | null;
    spec: unknown;
  };
  error?: string;
}> {
  try {
    if (!prompt || !prompt.trim()) {
      return { success: false, error: "Vui lòng nhập mô tả ứng dụng (Prompt)" };
    }

    const google = getGoogleAI();

    const { object: appSpec } = await generateObject({
      model: google("gemini-3.5-flash"),
      schema: AppSpecSchema,
      prompt: `You are an expert Enterprise Data Architect.
Create a structured JSON Application Specification based on user requirements:
"${prompt}"

STRICT RULES:
1. Field names must be snake_case (e.g., full_name, created_at, phone_number).
2. Data types allowed: "string", "number", "boolean", "date", "textarea", "currency", "phone", "multiselect", "rating", "address", "file".
3. Components allowed: "TextInput", "NumberInput", "EmailInput", "Select", "DatePicker", "Checkbox", "Textarea", "CurrencyInput", "PhoneInput", "MultiSelect", "Rating", "AddressInput", "FileUpload".
4. If component is "Select" or "MultiSelect", provide options array with { label, value }.
5. Provide a realistic appId starting with app_ (e.g., app_customer_crm).
6. Choose the visual theme that best matches the application's domain from exactly one of: "blue", "emerald", "violet", "amber", "rose".
7. Set isPublic to false only for internal fields that should stay out of the public form. Keep it true for fields suitable for public data collection.
8. Keep savedViews omitted for a new app until the user creates a saved view in the app UI.
9. Use visibleWhen for simple conditional fields and relation for entity lookups only when the prompt clearly requires them.
10. Use publicForm only when the prompt asks for an expiring public form, a thank-you message, or duplicate prevention.
11. Use workflow for explicit status transition requirements and set locale defaults to vi, VND, Asia/Ho_Chi_Minh, DD/MM/YYYY unless the user requests another locale.
`,
    });

    // Check unique appId
    let targetAppId = appSpec.appId;
    const existing = await prisma.appDefinition.findUnique({
      where: { appId: targetAppId },
    });
    if (existing) {
      targetAppId = `${targetAppId}_${Date.now().toString(36)}`;
      appSpec.appId = targetAppId;
    }

    const session = await auth();
    let ownerId = session?.user?.id;
    if (!ownerId) {
      const fallbackAdmin = await prisma.user.findFirst({
        where: { platformRole: "SUPER_ADMIN" },
      });
      ownerId = fallbackAdmin?.id;
    }

    const savedApp = await prisma.appDefinition.create({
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

    return { success: true, app: savedApp };
  } catch (error: unknown) {
    console.error("generateAppAction error:", error);
    const message =
      error instanceof Error ? error.message : "Không thể khởi tạo ứng dụng";
    return { success: false, error: message };
  }
}

export async function refineAppAction(
  appId: string,
  refinePrompt: string
): Promise<{
  success: boolean;
  app?: {
    id: string;
    appId: string;
    appName: string;
    description: string | null;
    spec: unknown;
  };
  error?: string;
}> {
  try {
    if (!appId) {
      return { success: false, error: "Thiếu mã ứng dụng" };
    }
    if (!refinePrompt || !refinePrompt.trim()) {
      return { success: false, error: "Vui lòng nhập yêu cầu cập nhật ứng dụng" };
    }

    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }

    const currentApp = await prisma.appDefinition.findUnique({
      where: { appId },
    });

    if (!currentApp) {
      return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };
    }

    const currentSpec = AppSpecSchema.parse(currentApp.spec) as AppSpec;
    const google = getGoogleAI();

    const { object: updatedSpec } = await generateObject({
      model: google("gemini-3.5-flash"),
      schema: AppSpecSchema,
      prompt: `You are an expert Enterprise Data Architect.
You need to update an existing Application Specification based on a user's refinement request.

Current Application Specification:
${JSON.stringify(currentSpec, null, 2)}

User Refinement Request:
"${refinePrompt}"

CRITICAL RULES:
1. PRESERVE all existing field names (fieldName) and entities so existing database records are not broken.
2. Only add new fields or entities, or update labels/components/validation as requested.
3. Keep the original appId (${appId}).
4. Ensure all field names follow snake_case.
5. Preserve the existing theme unless the user explicitly requests a visual style change. If a style change is requested, choose exactly one theme from "blue", "emerald", "violet", "amber", or "rose".
6. Preserve existing isPublic flags unless the refinement request explicitly changes public form visibility.
7. Preserve the existing savedViews configuration unless the refinement request explicitly asks to change saved views.
8. Preserve visibleWhen and relation metadata unless the refinement request explicitly changes those relationships or conditions.
9. Preserve publicForm settings unless the refinement request explicitly asks to change public sharing behavior.
10. Preserve workflow and locale settings unless the refinement request explicitly asks to change them.
`,
    });

    // Ensure appId remains identical
    updatedSpec.appId = appId;
    if (currentSpec.savedViews && !updatedSpec.savedViews) {
      updatedSpec.savedViews = currentSpec.savedViews;
    }

    const updatedApp = await prisma.appDefinition.update({
      where: { appId },
      data: {
        appName: updatedSpec.appName,
        description: updatedSpec.description || null,
        spec: updatedSpec as unknown as Prisma.InputJsonValue,
      },
    });

    try {
      await prisma.appDataRecord.create({
        data: {
          appId,
          entityName: "__system_audit",
          data: {
            action: "REFINE_SCHEMA",
            targetEntity: "__app_schema",
            details: refinePrompt,
            summary: `Chỉnh sửa cấu trúc ứng dụng: "${refinePrompt.slice(0, 80)}"`,
            timestamp: new Date().toISOString(),
            actorRole: "Admin",
          },
        },
      });
    } catch {
      // Non-blocking audit log
    }

    revalidatePath(`/app/${appId}`);
    return { success: true, app: updatedApp };
  } catch (error: unknown) {
    console.error("refineAppAction error:", error);
    const message =
      error instanceof Error ? error.message : "Không thể cập nhật ứng dụng";
    return { success: false, error: message };
  }
}

type MockDataActionResult = {
  success: boolean;
  count?: number;
  error?: string;
};

function getMockFieldSchema(field: FieldSpec) {
  let schema: z.ZodTypeAny;

  if (field.component === "Select" && field.options?.length) {
    const optionValues = field.options.map((option) => option.value);
    schema = z.enum(optionValues as [string, ...string[]]);
  } else {
    switch (field.dataType) {
      case "number":
        schema = z.number();
        break;
      case "boolean":
        schema = z.boolean();
        break;
      case "date":
        schema = z.string().describe("ISO 8601 date string");
        break;
      default:
        schema = z.string();
    }
  }

  const description = [
    field.label,
    field.component === "Select" && field.options?.length
      ? `Choose one of: ${field.options
          .map((option) => `${option.value} (${option.label})`)
          .join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join(". ");

  schema = schema.describe(description);
  return field.required ? schema : schema.optional();
}

function buildMockDataSchema(entity: EntitySpec) {
  const shape = Object.fromEntries(
    entity.fields.map((field) => [field.fieldName, getMockFieldSchema(field)])
  );
  return z.object(shape);
}

/**
 * Generate realistic demo records for an entity and persist them in one batch.
 * The action intentionally uses the entity's metadata to keep generated data
 * compatible with the dynamic form and table components.
 */
export async function generateMockDataAction(
  appId: string,
  entityName: string,
  count = 5
): Promise<MockDataActionResult> {
  try {
    if (!appId?.trim()) {
      return { success: false, error: "Thiếu mã ứng dụng" };
    }
    if (!entityName?.trim()) {
      return { success: false, error: "Thiếu tên entity" };
    }
    if (!Number.isInteger(count) || count < 5 || count > 12) {
      return {
        success: false,
        error: "Số lượng dữ liệu mẫu phải là số nguyên từ 5 đến 12",
      };
    }

    const currentApp = await prisma.appDefinition.findUnique({
      where: { appId },
    });
    if (!currentApp) {
      return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };
    }

    const appSpec = AppSpecSchema.parse(currentApp.spec) as AppSpec;
    const entity = appSpec.entities.find(
      (candidate) => candidate.entityName === entityName
    );
    if (!entity) {
      return {
        success: false,
        error: `Không tìm thấy entity ${entityName} trong ứng dụng ${appId}`,
      };
    }
    if (entity.fields.length === 0) {
      return {
        success: false,
        error: "Entity phải có ít nhất một field để sinh dữ liệu mẫu",
      };
    }

    const google = getGoogleAI();
    const rowSchema = buildMockDataSchema(entity);
    const { object: generatedRows } = await generateObject({
      model: google("gemini-3.5-flash"),
      schema: z.array(rowSchema).length(count),
      prompt: `Generate ${count} realistic and varied sample records for the ${entity.displayName || entity.entityName} entity in a Vietnamese application.

Entity fields and constraints:
${JSON.stringify(entity.fields, null, 2)}

Rules:
- Return exactly ${count} records.
- Use natural, realistic values that match each field's data type and label.
- Keep Select values exactly equal to one of the declared option values.
- When a Select field represents status or workflow, distribute records across its options as evenly as possible.
- Use ISO 8601 dates for date fields.
- Keep records varied and internally consistent.
`,
    });

    if (generatedRows.length !== count) {
      return {
        success: false,
        error: `AI returned ${generatedRows.length} records instead of ${count}`,
      };
    }

    const rows = generatedRows.map((row) =>
      rowSchema.parse(row)
    ) as Array<Record<string, unknown>>;

    const result = await prisma.appDataRecord.createMany({
      data: rows.map((data) => ({
        appId,
        entityName,
        data: data as Prisma.InputJsonValue,
      })),
    });

    revalidatePath(`/app/${appId}`);
    return { success: true, count: result.count };
  } catch (error: unknown) {
    console.error("generateMockDataAction error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Không thể sinh dữ liệu mẫu";
    return { success: false, error: message };
  }
}
