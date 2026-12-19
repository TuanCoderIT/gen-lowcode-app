"use server";

import { revalidatePath } from "next/cache";
import { generateObject } from "ai";
import { generateAppSpecText } from "@/lib/ai/generateAppSpec";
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
import {
  sanitizeAppSpecRelations,
  sanitizeAppSpecStructure,
  sortEntitiesByDependency,
} from "@/lib/relations/relationUtils";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { APP_CREATION_FORBIDDEN, getHomeAccess } from "@/server/security/homeAccess";
import { checkAiRateLimit } from "@/server/security/rateLimiter";
import { hideAllFieldsFromPublic } from "@/lib/public-form/publicForm";
import { validateAndNormalizeSemanticSpec } from "@/lib/schema-evolution/validateSemanticSpec";
import { assertBusinessConfig, prepareBusinessRecord, type RecordActor } from "@/server/services/businessRecords";
import { assertGroupRecordWrite, recordAccessScope } from "@/server/services/groupAccess";
import { hasDocumentFields, lineItemLimit } from "@/lib/validation/documentFields";
import { createManyBookingAware } from "@/server/services/bookingRecords";
import { randomUUID } from "node:crypto";
import {
  applyRefinePolicy,
  findBreakingChanges,
  type ExistingRecord,
} from "@/lib/schema-evolution/diffAppSpec";
import { SYSTEM_ENTITIES, saveSpecSnapshot } from "@/server/services/specHistory";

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
    const session = await auth();
    const ownerId = session?.user?.id;
    if (!ownerId) {
      return { success: false, error: "Vui lòng đăng nhập để tạo ứng dụng." };
    }

    const access = await getHomeAccess(ownerId);
    if (!access || access.appDestination) return { success: false, error: APP_CREATION_FORBIDDEN };

    const parsedSpec = AppSpecSchema.parse(templateSpec);
    assertBusinessConfig(parsedSpec);
    const hasExplicitPublicConfig =
      Boolean(templateSpec.publicForm) ||
      templateSpec.entities.some((entity) =>
        entity.fields.some((field) => field.isPublic === true)
      );
    const appSpec = hasExplicitPublicConfig ? parsedSpec : hideAllFieldsFromPublic(parsedSpec);
    let targetAppId = appSpec.appId;
    const existing = await prisma.appDefinition.findUnique({
      where: { appId: targetAppId },
    });

    if (existing) {
      targetAppId = `${targetAppId}_${Date.now().toString(36)}`;
      appSpec.appId = targetAppId;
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

function sanitizeGeneratedAppSpec(spec: AppSpec): AppSpec {
  return sanitizeAppSpecStructure(spec);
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

    const appSpec = await generateAppSpecText({
      model: google("gemini-helium"),
      timeoutMs: 60_000,
      validateSpec: (rawAppSpec) => {
        const semanticChecked = validateAndNormalizeSemanticSpec(sanitizeGeneratedAppSpec(rawAppSpec));
        if (semanticChecked.warnings.length > 0) {
          console.warn("[SemanticValidator:generate]", semanticChecked.warnings);
        }
        const validatedSpec = hideAllFieldsFromPublic(semanticChecked.spec);
        assertBusinessConfig(validatedSpec);
        return validatedSpec;
      },
      prompt: `You are an expert Enterprise Data Architect.
Create a structured JSON Application Specification based on user requirements:
"${prompt}"

STRICT RULES:
1. Field names must be snake_case (e.g., full_name, created_at, phone_number).
2. Data types allowed: "string", "number", "boolean", "date", "textarea", "currency", "phone", "multiselect", "rating", "address", "file", "signature", "vietqr", "location".
3. Components allowed: "TextInput", "NumberInput", "EmailInput", "Select", "DatePicker", "Checkbox", "Textarea", "CurrencyInput", "PhoneInput", "MultiSelect", "Rating", "AddressInput", "FileUpload", "SignaturePad", "VietQRInput", "LocationPicker".
4. If component is "Select" or "MultiSelect", provide options array with { label, value }.
   If component is "VietQRInput", you may optionally provide vietqrConfig ({ bankId, accountNo, accountName, amountField, descriptionField }) where amountField references a CurrencyInput/NumberInput fieldName in the same entity.
5. Provide a realistic appId starting with app_ (e.g., app_customer_crm).
6. Choose the visual theme that best matches the application's domain from exactly one of: "blue", "emerald", "violet", "amber", "rose".
7. Set isPublic to false for every field. The administrator chooses public fields later.
8. Keep savedViews omitted for a new app until the user creates a saved view in the app UI.
9. Omit optional properties ("relation", "visibleWhen", "validation", "placeholder", "defaultValue") completely when not needed. NEVER output empty strings "" for "relation.targetEntity" or "relation.displayField". Use "relation" only when linking to another entity in the entities array.
10. Use publicForm only when the prompt asks for an expiring public form, a thank-you message, or duplicate prevention.
11. Use workflow for explicit status transition requirements and set locale defaults to vi, VND, Asia/Ho_Chi_Minh, DD/MM/YYYY unless the user requests another locale.
12. Keep multi-entity schemas concise (5-8 key fields per entity) so the full specification generates cleanly.
Use entity.business for explicit manual actions. Conditions and assignments must reference existing fields. Set a typed initial value for each managed field. Use an option value for a Select. Omit business for plain CRUD. State unsupported requirements in the app description instead of inventing operations.
For appointment or rental requests, configure entity.booking with resourceField (relation or Select), distinct startField and endField (date/DatePicker), an optional text titleField, and optional status {field, initial, blocking}. Include the initial status in blocking, keep status internal and let the app owner enable public sharing.
For an enrolled group, use groupAccess with groupField, membershipEntity, membershipGroupField and membershipUserField. The group links must point to the same entity, and the membership entity must use business.access.assignmentField for the account ID. Do not publish group-private entities. Use allowBatch only for business actions that update their own record.
For explicit sales or receipts that post stock, use a manual business action with stockAdjustment {itemsField, productColumn, quantityColumn, stockField, direction}. Product column must link to another entity with a number stock field; quantity column is a number. Use decrease for sale and increase for receipt. Require a managed Select status and transition from its exact initial value to a different status in updates.
For a document edited as one unit (order, invoice draft, quotation), you may use dataType "line_items" with component "LineItems" and lineItems.columns (string, number, currency). The row's id is reserved and generated by the runtime. For independently tracked rows, use related entities. A numeric field or column may have formula {operation, operands, decimals?}. Example line total: {operation:"multiply",operands:[{kind:"field",field:"quantity"},{kind:"field",field:"unit_price"}]}. Example order total: {operation:"value",operands:[{kind:"sum",items:"items",column:"line_total"}]}. A sum is only allowed on a top-level field. Use "CurrencyInput" for monetary results and provide numeric bounds when relevant.
For internal sales with a product catalog that stores a numeric selling price, configure the unit-price column with valueFrom {relationColumn:"product_id",sourceField:"sale_price"} using the actual existing keys. relationColumn is a relation column on the same row. sourceField is a numeric field on its target entity. Do not use formula on the unit-price column, and keep the line-items field private. The price is copied and stored on the document.
13. When an entity references another entity (e.g. Student -> Class, Class -> Teacher, Order -> Customer), ALWAYS set "relation": { "targetEntity": "<ExactParentEntityName>", "displayField": "<ParentDisplayFieldName>" } on the foreign-key field (with component "Select" or "TextInput") and order entities from parent to child.
14. Set entity "publicRole": "intake" for external-facing submission tables (e.g. Order, Booking, Registration, Lead, SupportTicket) and "internal" for back-office/master tables (e.g. Product, Inventory, Room, Menu, Course, Tuition, Staff). For back-office fields on intake entities (e.g. status, total_amount, cost, assignee, tuition_fee), set "isInternalOnly": true and provide a sensible "defaultValue" (e.g. "Chờ xử lý" or "0") when required.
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

    const aiLimitError = checkAiRateLimit(authCheck.userId ?? "");
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }

    const currentApp = await prisma.appDefinition.findUnique({
      where: { appId },
    });

    if (!currentApp) {
      return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };
    }

    const currentSpec = AppSpecSchema.parse(currentApp.spec) as AppSpec;
    const google = getGoogleAI();

    const updatedSpec = await generateAppSpecText({
      model: google("gemini-helium"),
      timeoutMs: 60_000,
      validateSpec: (rawUpdatedSpec) => {
        const policyApplied = applyRefinePolicy(currentSpec, sanitizeGeneratedAppSpec(rawUpdatedSpec));
        const semanticChecked = validateAndNormalizeSemanticSpec(policyApplied);
        if (semanticChecked.warnings.length > 0) {
          console.warn("[SemanticValidator:refine]", semanticChecked.warnings);
        }
        assertBusinessConfig(semanticChecked.spec);
        return semanticChecked.spec;
      },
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
8. Preserve visibleWhen and relation metadata unless the refinement request explicitly asks to add, change, or REMOVE a relationship.
9. Preserve publicForm settings unless the refinement request explicitly asks to change public sharing behavior.
10. Preserve workflow and locale settings unless the refinement request explicitly asks to change them.
Preserve entity.business unless the request changes business rules. Add manual actions with exact field and entity identifiers and typed initial values for managed fields.
Preserve entity.booking and its field references unless the requested refinement changes the appointment configuration.
Preserve existing groupAccess and its membership identifiers unless the user explicitly changes access.
For manual sales or receipt posting use stockAdjustment, which aggregates a line-items field by product, checks available stock, and adjusts the linked numeric field. Configure a managed status field with an explicit source and destination.
Preserve existing formulas, line item columns and their identifiers unless the refinement explicitly changes them. Use line_items with component LineItems and lineItems.columns for rows nested in a document. Computed numbers use formula with operation and typed operands (number, field or top-level sum). Keep existing child entities and records when adding a nested field.
To copy a unit price from the selected catalog product, use valueFrom {relationColumn, sourceField} on the numeric line-item column, without formula. Use the actual relation-column and numeric catalog field keys, preserve existing line-item identifiers, and keep this line-items field private.
11. NEVER create a duplicate fieldName or add a redundant column with a similar label/purpose when an existing field already covers it. To fix a misconfigured column (e.g. wrong label, wrong component, missing Select options, or accidental relation), UPDATE the existing field in-place while preserving its fieldName.
12. Every Select or MultiSelect field without a "relation" MUST have a non-empty "options" array with unique non-empty "value" strings.
13. If the request asks to remove a relation from a field or convert a column to a status Select list, you MUST omit the "relation" property completely on that field and provide non-empty "options".
14. When the user asks to hide an internal field (e.g. tuition fee, cost, status, assignee) from the public form, set "isInternalOnly": true and "isPublic": false on that field (and provide a sensible "defaultValue" if required). When asked to disable public sharing, set "publicForm.isEnabled": false.
`,
    });

    // Ensure appId remains identical
    updatedSpec.appId = appId;
    if (currentSpec.savedViews && !updatedSpec.savedViews) {
      updatedSpec.savedViews = currentSpec.savedViews;
    }

    // Từ chối đặc tả mới nếu làm dữ liệu đang có không còn đọc được.
    const records = await prisma.appDataRecord.findMany({
      where: { appId, entityName: { notIn: SYSTEM_ENTITIES } },
      select: { entityName: true, data: true },
    });
    const issues = findBreakingChanges(currentSpec, updatedSpec, records as ExistingRecord[]);
    if (issues.length > 0) {
      return {
        success: false,
        error: `Không áp dụng thay đổi vì ảnh hưởng dữ liệu đang có: ${issues.join("; ")}.`,
      };
    }

    await saveSpecSnapshot(appId, currentApp.spec, refinePrompt.slice(0, 200));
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

/**
 * Xóa ứng dụng do chính chủ sở hữu (OWNER) hoặc Super Admin thực hiện.
 * Prisma Cascade sẽ tự động xóa app_data_records và app_members liên quan.
 */
export async function deleteAppAction(appId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const authCheck = await requireAppRole(appId, "OWNER");
    if (!authCheck.authorized) {
      return {
        success: false,
        error:
          authCheck.error ||
          "Chỉ chủ sở hữu (Owner) của ứng dụng mới có quyền xóa ứng dụng này.",
      };
    }

    const existingApp = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { appId: true },
    });

    if (!existingApp) {
      return {
        success: false,
        error: "Ứng dụng không tồn tại hoặc đã bị xóa trước đó.",
      };
    }

    await prisma.appDefinition.delete({
      where: { appId },
    });

    revalidatePath("/");
    revalidatePath("/profile");
    revalidatePath("/admin");
    revalidatePath("/admin/apps");

    return { success: true };
  } catch (error: unknown) {
    console.error("deleteAppAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể xóa ứng dụng.",
    };
  }
}

type MockDataActionResult = {
  success: boolean;
  count?: number;
  seededEntities?: string[];
  error?: string;
};

type RelationOptionEntry = {
  id: string;
  label: string;
};

function getMockFieldSchema(
  field: FieldSpec,
  relationOptions?: RelationOptionEntry[]
) {
  let schema: z.ZodTypeAny;

  if (field.lineItems) {
    const shape = Object.fromEntries(field.lineItems.columns.filter((column) => !column.formula && !column.valueFrom).map((column) => {
      let input = column.dataType === "string" ? z.string() : z.number().min(column.min ?? -Number.MAX_SAFE_INTEGER).max(column.max ?? Number.MAX_SAFE_INTEGER);
      if (column.dataType === "string" && column.required) input = z.string().min(1);
      return [column.fieldName, column.required ? input : input.optional()];
    }));
    schema = z.array(z.object(shape)).min(field.required ? 1 : 0).max(Math.min(lineItemLimit(field), 5));
  } else if (field.relation && relationOptions && relationOptions.length > 0) {
    // Dùng z.string() thay vì z.enum(50 UUIDs) để tránh lỗi Gemini "too many states for serving"
    schema = z.string();
  } else if (
    field.component === "Select" &&
    field.options?.length &&
    field.options.length <= 8
  ) {
    const optionValues = field.options.map((option) => option.value);
    schema = z.enum(optionValues as [string, ...string[]]);
  } else {
    switch (field.dataType) {
      case "number":
      case "currency":
      case "rating":
        schema = z.number();
        break;
      case "boolean":
        schema = z.boolean();
        break;
      case "date":
        schema = z.string();
        break;
      case "location":
        schema = z.object({
          lat: z.number(),
          lng: z.number(),
          address: z.string().optional(),
        });
        break;
      case "signature":
      case "vietqr":
      default:
        schema = z.string();
    }
  }

  schema = schema.describe(field.label);
  return field.required || (field.relation && relationOptions?.length)
    ? schema
    : schema.optional();
}

function buildMockDataSchema(
  entity: EntitySpec,
  relationOptionsMap: Record<string, RelationOptionEntry[]>
) {
  const shape = Object.fromEntries(
    entity.fields.filter((field) => !field.formula).map((field) => [
      field.fieldName,
      getMockFieldSchema(field, relationOptionsMap[field.fieldName]),
    ])
  );
  return z.object(shape);
}

async function loadParentRelationOptions(
  appId: string,
  appSpec: AppSpec,
  entity: EntitySpec,
  countPerParent: number,
  visitedEntities: Set<string>,
  seededEntities: string[],
  actor: RecordActor
): Promise<Record<string, RelationOptionEntry[]>> {
  const relationOptionsMap: Record<string, RelationOptionEntry[]> = {};

  const linkedFields = entity.fields.flatMap((field) => [
    { fieldName: field.fieldName, relation: field.relation },
    ...(field.lineItems?.columns.map((column) => ({ fieldName: `${field.fieldName}.${column.fieldName}`, relation: column.relation })) ?? []),
  ]);
  for (const field of linkedFields) {
    if (!field.relation) continue;
    const { targetEntity, displayField } = field.relation;

    let parentRecords = await prisma.appDataRecord.findMany({
      where: { appId, entityName: targetEntity, ...await recordAccessScope(appSpec, appId, targetEntity, actor, "read") },
      select: { id: true, data: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    // Nếu bảng cha chưa có dữ liệu và chưa được duyệt trong nhánh đệ quy hiện tại -> sinh bảng cha trước
    if (parentRecords.length === 0 && !visitedEntities.has(targetEntity)) {
      const childSeedResult = await seedEntityMockData(
        appId,
        appSpec,
        targetEntity,
        countPerParent,
        visitedEntities,
        seededEntities,
        actor
      );
      if (childSeedResult.success) {
        parentRecords = await prisma.appDataRecord.findMany({
          where: { appId, entityName: targetEntity, ...await recordAccessScope(appSpec, appId, targetEntity, actor, "read") },
          select: { id: true, data: true },
          orderBy: { createdAt: "desc" },
          take: 50,
        });
      }
    }

    relationOptionsMap[field.fieldName] = parentRecords.map((record) => {
      const recordData = (record.data as Record<string, unknown>) || {};
      return {
        id: record.id,
        label: String(recordData[displayField] ?? record.id),
      };
    });
  }

  return relationOptionsMap;
}

async function seedEntityMockData(
  appId: string,
  appSpec: AppSpec,
  entityName: string,
  count: number,
  visitedEntities: Set<string>,
  seededEntities: string[],
  actor: RecordActor
): Promise<{ success: boolean; count: number; error?: string }> {
  if (visitedEntities.has(entityName)) {
    return { success: true, count: 0 };
  }
  visitedEntities.add(entityName);

  const entity = appSpec.entities.find(
    (candidate) => candidate.entityName === entityName
  );
  if (!entity) {
    return {
      success: false,
      count: 0,
      error: `Không tìm thấy entity ${entityName} trong ứng dụng ${appId}`,
    };
  }
  if (entity.fields.length === 0) {
    return {
      success: false,
      count: 0,
      error: "Entity phải có ít nhất một field để sinh dữ liệu mẫu",
    };
  }

  const relationOptionsMap = await loadParentRelationOptions(
    appId,
    appSpec,
    entity,
    count,
    visitedEntities,
    seededEntities,
    actor
  );

  const google = getGoogleAI();
  const rowSchema = buildMockDataSchema(entity, relationOptionsMap);
  const { object: rawRows } = await generateObject({
    model: google("gemini-3.5-flash-lite"),
    // Không ép .length(count) trong JSON Schema để tránh lỗi "too many states for serving" của Gemini
    schema: z.array(rowSchema),
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(60_000),
    prompt: `Generate ${count} realistic and varied sample records for the ${entity.displayName || entity.entityName} entity in a Vietnamese application.

Entity fields and constraints:
${JSON.stringify(
      entity.fields.map((f) => ({
        fieldName: f.fieldName,
        label: f.label,
        dataType: f.dataType,
        component: f.component,
        required: f.required,
        options: f.options,
        lineItems: f.lineItems && { columns: f.lineItems.columns.filter((column) => !column.formula && !column.valueFrom) },
      })),
      null,
      2
    )}

Parent relation options (use these exact record IDs for relation fields):
${JSON.stringify(
      Object.fromEntries(
        Object.entries(relationOptionsMap).map(([k, v]) => [k, v.slice(0, 10)])
      ),
      null,
      2
    )}

Rules:
- Return exactly ${count} records.
- Use natural, realistic values that match each field's data type and label.
- Keep Select values exactly equal to one of the declared option values.
- For relation fields with available parent options, MUST set the exact parent record "id" and distribute across available parents.
- When a Select field represents status or workflow, distribute records across its options as evenly as possible.
- Use ISO 8601 dates for date fields.
- For signature fields, return an empty string "".
- Keep records varied and internally consistent.
`,
  });

  if (!rawRows || rawRows.length === 0) {
    return {
      success: false,
      count: 0,
      error: "AI không trả về dữ liệu mẫu nào.",
    };
  }

  // Hậu xử lý: đảm bảo relation & Select luôn hợp lệ 100% và giới hạn đúng count
  const generatedRows = rawRows.slice(0, count).map((row, rowIndex) => {
    const normalizedRow: Record<string, unknown> = { ...row };
    for (const field of entity.fields) {
      if (field.dataType === "signature" || field.component === "SignaturePad") {
        normalizedRow[field.fieldName] = "";
      }
      const relOpts = relationOptionsMap[field.fieldName];
      if (field.relation && relOpts && relOpts.length > 0) {
        const currentVal = String(normalizedRow[field.fieldName] ?? "");
        const isValidId = relOpts.some((opt) => opt.id === currentVal);
        if (!isValidId) {
          normalizedRow[field.fieldName] =
            relOpts[rowIndex % relOpts.length].id;
        }
      }
      if (
        field.component === "Select" &&
        !field.relation &&
        field.options?.length
      ) {
        const currentVal = normalizedRow[field.fieldName];
        const isValidOpt = field.options.some((opt) => opt.value === currentVal);
        if (!isValidOpt && field.required) {
          normalizedRow[field.fieldName] =
            field.options[rowIndex % field.options.length].value;
        }
      }
    }
    return normalizedRow;
  });

  const rows = generatedRows.map((row, index) => {
    const parsedRow = rowSchema.parse(row) as Record<string, unknown>;
    for (const field of entity.fields) {
      const items = parsedRow[field.fieldName];
      if (field.lineItems && Array.isArray(items)) {
        parsedRow[field.fieldName] = items.map((entry, rowIndex) => {
          const line: Record<string, unknown> = { ...(entry as Record<string, unknown>), id: randomUUID() };
          for (const column of field.lineItems!.columns) {
            const options = relationOptionsMap[`${field.fieldName}.${column.fieldName}`];
            if (column.relation && options?.length && !options.some((option) => option.id === line[column.fieldName])) {
              line[column.fieldName] = options[(index + rowIndex) % options.length].id;
            }
          }
          return line;
        });
      }
      if (!field.relation) continue;
      const options = relationOptionsMap[field.fieldName];
      if (!options?.length) continue;
      const currentVal = parsedRow[field.fieldName];
      if (!options.some((opt) => opt.id === currentVal)) {
        parsedRow[field.fieldName] = options[index % options.length].id;
      }
    }
    return parsedRow;
  });

  const validatedRows = [];
  const validatedFields = Boolean(entity.business || hasDocumentFields(entity.fields));
  for (const row of rows) {
    const data = validatedFields ? await prepareBusinessRecord(prisma, appId, entity, row, actor, { spec: appSpec }) : row;
    await assertGroupRecordWrite(prisma, appSpec, appId, entityName, actor, data);
    validatedRows.push(data);
  }
  const result = await createManyBookingAware(appId, entity, validatedRows.map((data) => ({
    appId,
    entityName,
    data: data as Prisma.InputJsonValue,
    ...(validatedFields ? { createdBy: actor.userId, updatedBy: actor.userId } : {}),
  })));

  seededEntities.push(entity.displayName || entity.entityName);
  return { success: true, count: result.count };
}

/**
 * Generate realistic demo records for an entity and persist them in one batch.
 * Automatically seeds missing parent entities first so relation foreign keys stay valid.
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

    const authCheck = await requireAppRole(appId, "EDITOR");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }

    const aiLimitError = checkAiRateLimit(authCheck.userId ?? "");
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }

    const currentApp = await prisma.appDefinition.findUnique({
      where: { appId },
    });
    if (!currentApp) {
      return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };
    }

    const appSpec = sanitizeAppSpecRelations(
      AppSpecSchema.parse(currentApp.spec) as AppSpec
    );
    const visitedEntities = new Set<string>();
    const seededEntities: string[] = [];

    const seedResult = await seedEntityMockData(
      appId,
      appSpec,
      entityName,
      count,
      visitedEntities,
      seededEntities,
      authCheck
    );

    if (!seedResult.success) {
      return { success: false, error: seedResult.error };
    }

    revalidatePath(`/app/${appId}`);
    return {
      success: true,
      count: seedResult.count,
      seededEntities,
    };
  } catch (error: unknown) {
    console.error("generateMockDataAction error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Không thể sinh dữ liệu mẫu";
    return { success: false, error: message };
  }
}

/**
 * Sinh dữ liệu mẫu đồng bộ cho toàn bộ bảng theo đúng thứ tự Topo (cha trước, con sau),
 * đảm bảo toàn bộ khóa ngoại giữa các bảng liên kết thật với nhau.
 */
export async function generateAllMockDataAction(
  appId: string,
  countPerEntity = 5
): Promise<MockDataActionResult> {
  try {
    if (!appId?.trim()) {
      return { success: false, error: "Thiếu mã ứng dụng" };
    }
    const authCheck = await requireAppRole(appId, "EDITOR");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }
    const aiLimitError = checkAiRateLimit(authCheck.userId ?? "");
    if (aiLimitError) {
      return { success: false, error: aiLimitError };
    }
    const currentApp = await prisma.appDefinition.findUnique({
      where: { appId },
    });
    if (!currentApp) {
      return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };
    }

    const appSpec = sanitizeAppSpecRelations(
      AppSpecSchema.parse(currentApp.spec) as AppSpec
    );
    const orderedEntities = sortEntitiesByDependency(appSpec.entities);
    const visitedEntities = new Set<string>();
    const seededEntities: string[] = [];
    let totalCount = 0;

    for (const entity of orderedEntities) {
      if (visitedEntities.has(entity.entityName)) continue;
      const res = await seedEntityMockData(
        appId,
        appSpec,
        entity.entityName,
        countPerEntity,
        visitedEntities,
        seededEntities,
        authCheck
      );
      if (!res.success) {
        return { success: false, error: res.error };
      }
      totalCount += res.count;
    }

    revalidatePath(`/app/${appId}`);
    return {
      success: true,
      count: totalCount,
      seededEntities,
    };
  } catch (error: unknown) {
    console.error("generateAllMockDataAction error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Không thể sinh dữ liệu mẫu toàn bộ bảng";
    return { success: false, error: message };
  }
}
