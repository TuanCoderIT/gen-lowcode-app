import type { AppSpec, EntitySpec, FieldSpec } from "@/lib/schemas/appSpecSchema";
import { buildRuntimeZodSchema } from "@/lib/validation/buildRuntimeZod";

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
  return entity.fields.filter((field) => field.isPublic !== false);
}

/** Thực thể được dùng cho biểu mẫu công khai: thực thể đầu tiên có trường công khai. */
export function pickPublicEntity(spec: AppSpec): EntitySpec | undefined {
  return spec.entities.find((entity) => getPublicFields(entity).length > 0) ?? spec.entities[0];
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

  const entity = spec.entities.find((item) => item.entityName === entityName);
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

  // Chuyển Date về chuỗi ISO và bỏ khóa undefined trước khi lưu JSONB.
  return {
    success: true,
    data: JSON.parse(JSON.stringify(parsed.data)) as Record<string, unknown>,
  };
}
