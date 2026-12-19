"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { AppSpecSchema, type AppSpec } from "@/lib/schemas/appSpecSchema";
import { canHideFieldFromPublic, isPublicFormEnabled, pickPublicEntity } from "@/lib/public-form/publicForm";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { saveSpecSnapshot } from "@/server/services/specHistory";
import { isGroupPrivate } from "@/lib/security/groupAccess";
import { hasLineItemLookups } from "@/lib/validation/documentFields";

export type PublicFormSettings = {
  isEnabled: boolean;
  entityName: string;
  entities: Array<{
    entityName: string;
    displayName: string;
    publicRole?: "intake" | "internal";
    fields: Array<{
      fieldName: string;
      label: string;
      required: boolean;
      hasDefaultValue: boolean;
      isInternalOnly: boolean;
      isPublic: boolean;
    }>;
  }>;
};

async function loadSpec(appId: string): Promise<AppSpec | null> {
  const app = await prisma.appDefinition.findUnique({ where: { appId } });
  return app ? AppSpecSchema.parse(app.spec) : null;
}

export async function getPublicFormSettingsAction(
  appId: string
): Promise<{ success: boolean; settings?: PublicFormSettings; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) return { success: false, error: authCheck.error };

    const spec = await loadSpec(appId);
    if (!spec) return { success: false, error: "Không tìm thấy ứng dụng." };

    return {
      success: true,
      settings: {
        isEnabled: isPublicFormEnabled(spec),
        entityName: pickPublicEntity(spec)?.entityName ?? "",
        entities: spec.entities.filter((entity) => !isGroupPrivate(spec, entity.entityName)).map((entity) => ({
          entityName: entity.entityName,
          displayName: entity.displayName,
          publicRole: entity.publicRole,
          fields: entity.fields.map((field) => ({
            fieldName: field.fieldName,
            label: field.label,
            required: field.required,
            hasDefaultValue: field.defaultValue !== undefined && field.defaultValue !== "",
            isInternalOnly: field.isInternalOnly === true || Boolean(field.formula) || hasLineItemLookups(field) || field.fieldName === entity.booking?.status?.field,
            isPublic: field.isPublic !== false && !field.formula && !hasLineItemLookups(field) && field.fieldName !== entity.booking?.status?.field,
          })),
        })),
      },
    };
  } catch (error: unknown) {
    console.error("getPublicFormSettingsAction error:", error);
    return { success: false, error: "Không thể đọc cấu hình chia sẻ." };
  }
}

/** Quản trị viên xác nhận danh sách trường công khai trước khi biểu mẫu được mở. */
export async function savePublicFormSettingsAction(
  appId: string,
  entityName: string,
  publicFieldNames: string[],
  isEnabled: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) return { success: false, error: authCheck.error };

    const spec = await loadSpec(appId);
    const entity = spec?.entities.find((item) => item.entityName === entityName);
    if (!spec || !entity) return { success: false, error: "Không tìm thấy dữ liệu cần chia sẻ." };
    if (isGroupPrivate(spec, entityName)) return { success: false, error: "Bảng giới hạn theo nhóm chỉ dùng nội bộ." };

    const selected = new Set(entity.fields.filter((field) => !field.formula && !hasLineItemLookups(field) && field.fieldName !== entity.booking?.status?.field
      && publicFieldNames.includes(field.fieldName)).map((field) => field.fieldName));
    if (isEnabled) {
      if (entity.fields.some((field) => field.required && hasLineItemLookups(field))) {
        return { success: false, error: "Bảng có dòng hàng bắt buộc lấy dữ liệu từ danh mục nội bộ. Hãy chọn bảng khác cho biểu mẫu công khai." };
      }
      if (!entity.fields.some((field) => selected.has(field.fieldName))) {
        return { success: false, error: "Hãy chọn ít nhất một trường công khai." };
      }
      const booking = entity.booking;
      if (booking && [booking.resourceField, booking.startField, booking.endField].some((field) => !selected.has(field))) {
        return { success: false, error: "Biểu mẫu đặt lịch cần mở trường tài nguyên, giờ bắt đầu và giờ kết thúc." };
      }
      const missing = entity.fields.filter(
        (field) => field.fieldName !== entity.booking?.status?.field && !canHideFieldFromPublic(field) && !selected.has(field.fieldName)
      );
      if (missing.length > 0) {
        return {
          success: false,
          error: `Trường bắt buộc (chưa có giá trị mặc định) phải được công khai: ${missing
            .map((field) => field.label)
            .join(", ")}.`,
        };
      }
    }

    const nextSpec: AppSpec = {
      ...spec,
      publicForm: { ...spec.publicForm, isEnabled },
      // Mỗi ứng dụng có một biểu mẫu công khai, nên các thực thể khác được đặt riêng tư.
      entities: spec.entities.map((item) => ({
        ...item,
        fields: item.fields.map((field) => ({
          ...field,
          isPublic: item.entityName === entityName && selected.has(field.fieldName),
        })),
      })),
    };

    await saveSpecSnapshot(appId, spec, "Thay đổi cấu hình biểu mẫu công khai");
    await prisma.appDefinition.update({
      where: { appId },
      data: { spec: nextSpec as unknown as Prisma.InputJsonValue },
    });
    revalidatePath(`/app/${appId}`);
    revalidatePath(`/share/${appId}`);
    return { success: true };
  } catch (error: unknown) {
    console.error("savePublicFormSettingsAction error:", error);
    return { success: false, error: "Không thể lưu cấu hình chia sẻ." };
  }
}
