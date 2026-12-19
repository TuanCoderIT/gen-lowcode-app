import type { AppSpec, EntitySpec, FieldSpec } from "@/lib/schemas/appSpecSchema";
import { buildRuntimeZodSchema } from "@/lib/validation/buildRuntimeZod";
import { hasLineItemLookups } from "@/lib/validation/documentFields";
import { isGroupPrivate } from "@/lib/security/groupAccess";

export function isPublicFormEnabled(spec: Pick<AppSpec, "publicForm">) {
  return spec.publicForm?.isEnabled !== false;
}

export function isPublicFormExpired(spec: Pick<AppSpec, "publicForm">, now = Date.now()) {
  const expiresAt = spec.publicForm?.expiresAt;
  if (!expiresAt) return false;
  const time = new Date(expiresAt).getTime();
  return !Number.isNaN(time) && time <= now;
}

export function getPublicFields(entity: EntitySpec): FieldSpec[] {
  return entity.fields.filter((field) => field.isPublic !== false
    && !field.formula
    && !hasLineItemLookups(field)
    && field.fieldName !== entity.booking?.status?.field
    && !entity.business?.managedFields.some((item) => item.field === field.fieldName)
    && entity.business?.access?.assignmentField !== field.fieldName);
}

export function allowsPublicRelationLookup(spec: AppSpec, entityName: string) {
  if (entityName.startsWith("__") || isGroupPrivate(spec, entityName)) return false;
  const access = spec.entities.find((item) => item.entityName === entityName)?.business?.access;
  const rls = spec.permissions?.rowLevelSecurity;
  return (!access || (access.editors !== "assigned" && access.viewers !== "assigned")) &&
    (!rls?.enabled || Boolean(rls.publicReadEntities?.includes(entityName)));
}

/** Thực thể được dùng cho biểu mẫu công khai: thực thể đầu tiên có trường công khai, hoặc thực thể intake. */
export function pickPublicEntity(spec: AppSpec): EntitySpec | undefined {
  const eligible = spec.entities.filter((entity) => !isGroupPrivate(spec, entity.entityName));
  return (
    eligible.find((entity) => getPublicFields(entity).length > 0) ??
    eligible.find((entity) => entity.publicRole === "intake") ??
    eligible[0]
  );
}

/** Kiểm tra trường có thể ẩn khỏi biểu mẫu công khai hay không (không bắt buộc hoặc đã có giá trị mặc định). */
export function canHideFieldFromPublic(field: FieldSpec): boolean {
  return Boolean(field.formula) || !field.required || (field.defaultValue !== undefined && field.defaultValue !== "");
}

function coerceDefaultValue(field: FieldSpec): unknown {
  if (field.defaultValue === undefined || field.defaultValue === "") return undefined;
  if (field.dataType === "number" || field.dataType === "currency") {
    const num = Number(field.defaultValue);
    return Number.isNaN(num) ? undefined : num;
  }
  if (field.dataType === "boolean") {
    return field.defaultValue === "true";
  }
  return field.defaultValue;
}

/** Ứng dụng do AI sinh: không trường nào công khai cho tới khi quản trị viên xác nhận. */
export function hideAllFieldsFromPublic(spec: AppSpec): AppSpec {
  return {
    ...spec,
    publicForm: { ...spec.publicForm, isEnabled: false },
    entities: spec.entities.map((entity) => ({
      ...entity,
      fields: entity.fields.map((field) => ({ ...field, isPublic: false })),
    })),
  };
}

export type PublicSubmissionResult =
  | { success: true; data: Record<string, unknown> }
  | { success: false; error: string };

/**
 * Chốt kiểm tra phía máy chủ cho biểu mẫu công khai: trạng thái bật, thời hạn,
 * thực thể hợp lệ, chỉ nhận trường công khai và kiểm tra bằng Zod.
 */
export function validatePublicSubmission(
  spec: AppSpec,
  entityName: string,
  data: Record<string, unknown>
): PublicSubmissionResult {
  if (!isPublicFormEnabled(spec)) {
    return { success: false, error: "Biểu mẫu công khai chưa được bật." };
  }
  if (isPublicFormExpired(spec)) {
    return { success: false, error: "Biểu mẫu đã hết hạn nhận phản hồi." };
  }

  const entity = isGroupPrivate(spec, entityName) ? undefined : spec.entities.find((item) => item.entityName === entityName);
  const fields = entity ? getPublicFields(entity) : [];
  if (fields.length === 0) {
    return { success: false, error: "Biểu mẫu không nhận dữ liệu cho mục này." };
  }

  const allowed: Record<string, unknown> = {};
  for (const field of fields) {
    if (data[field.fieldName] !== undefined) {
      allowed[field.fieldName] = data[field.fieldName];
    }
  }

  const parsed = buildRuntimeZodSchema(fields).safeParse(allowed);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
    };
  }

  const merged: Record<string, unknown> = { ...parsed.data };
  for (const field of entity?.fields ?? []) {
    if (field.isPublic === false && merged[field.fieldName] === undefined) {
      const fallback = coerceDefaultValue(field);
      if (fallback !== undefined) {
        merged[field.fieldName] = fallback;
      }
    }
  }

  // Chuyển Date về chuỗi ISO và bỏ khóa undefined trước khi lưu JSONB.
  return {
    success: true,
    data: JSON.parse(JSON.stringify(merged)) as Record<string, unknown>,
  };
}
