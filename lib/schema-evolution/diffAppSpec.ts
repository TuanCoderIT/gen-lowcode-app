import type { AppSpec, FieldSpec } from "@/lib/schemas/appSpecSchema";

export type ExistingRecord = { entityName: string; data: Record<string, unknown> };

const TEXT_TYPES = new Set(["string", "textarea", "address", "phone"]);
const SCALAR_TYPES = new Set([...TEXT_TYPES, "number", "currency", "date", "rating"]);

/** Giá trị đã lưu theo kiểu cũ có còn đọc đúng theo kiểu mới hay không. */
function isCompatibleType(from: string, to: string) {
  if (from === to) return true;
  if (TEXT_TYPES.has(to)) return to !== "phone" && SCALAR_TYPES.has(from);
  if (to === "number") return from === "currency" || from === "rating";
  if (to === "currency") return from === "number";
  return false;
}

const hasValue = (value: unknown) =>
  value !== undefined && value !== null && value !== "" &&
  !(Array.isArray(value) && value.length === 0);

function checkField(before: FieldSpec, after: FieldSpec, values: unknown[]): string | null {
  const name = `"${before.label}" (${before.fieldName})`;

  if (!isCompatibleType(before.dataType, after.dataType)) {
    return `Đổi kiểu trường ${name} từ ${before.dataType} sang ${after.dataType}`;
  }
  if ((before.relation?.targetEntity ?? "") !== (after.relation?.targetEntity ?? "")) {
    return `Thay đổi liên kết của trường ${name}`;
  }
  if (before.lineItems && after.lineItems) {
    const items = values.filter(Array.isArray);
    if (items.some((rows) => rows.length > (after.lineItems?.maxRows ?? 100))) {
      return `Giới hạn dòng mới của ${name} thấp hơn số dòng đang có`;
    }
    for (const column of before.lineItems.columns) {
      const populated = items.some((rows) => rows.some((row: unknown) =>
        row && typeof row === "object" && hasValue((row as Record<string, unknown>)[column.fieldName])));
      if (!populated) continue;
      const next = after.lineItems.columns.find((item) => item.fieldName === column.fieldName);
      if (!next || !isCompatibleType(column.dataType, next.dataType) ||
        column.relation?.targetEntity !== next.relation?.targetEntity) {
        return `Xóa hoặc đổi kiểu hay liên kết của cột "${column.label}" đang có dữ liệu trong ${name}`;
      }
    }
  }
  if (!after.relation && after.options?.length) {
    const allowed = new Set(after.options.map((option) => option.value));
    const orphaned = [...new Set(values.flat().map(String).filter((value) => !allowed.has(value)))];
    if (orphaned.length) {
      const examples = orphaned.slice(0, 5).map((value) => `“${value.slice(0, 80)}”`).join(", ");
      const remaining = orphaned.length > 5 ? ` và ${orphaned.length - 5} giá trị khác` : "";
      return `Danh sách lựa chọn của trường ${name} thiếu giá trị đang được sử dụng: ${examples}${remaining}`;
    }
  }
  return null;
}

/**
 * Liệt kê thay đổi phá hủy: chỉ tính những thay đổi làm dữ liệu ĐANG CÓ
 * không còn hiển thị hoặc không còn hợp lệ.
 */
export function findBreakingChanges(
  before: AppSpec,
  after: AppSpec,
  records: ExistingRecord[]
): string[] {
  const issues: string[] = [];

  for (const entity of before.entities) {
    const rows = records.filter((record) => record.entityName === entity.entityName);
    if (rows.length === 0) continue;

    const next = after.entities.find((item) => item.entityName === entity.entityName);
    if (!next) {
      issues.push(`Xóa hoặc đổi tên thực thể "${entity.displayName}" đang có ${rows.length} bản ghi`);
      continue;
    }

    for (const field of entity.fields) {
      const values = rows.map((row) => row.data[field.fieldName]).filter(hasValue);
      if (values.length === 0) continue;

      const nextField = next.fields.find((item) => item.fieldName === field.fieldName);
      const issue = nextField
        ? checkField(field, nextField, values)
        : `Xóa hoặc đổi tên trường "${field.label}" (${field.fieldName}) đang có ${values.length} giá trị`;
      if (issue) issues.push(issue);
    }
  }

  return issues;
}

/** AI không được tự mở rộng công khai, nhưng được phép thu hẹp (đặt isInternalOnly hoặc tắt isEnabled). */
export function applyRefinePolicy(before: AppSpec, after: AppSpec): AppSpec {
  const nextIsEnabled =
    after.publicForm?.isEnabled === false ? false : before.publicForm?.isEnabled;

  return {
    ...after,
    // AI được sửa thời hạn, lời cảm ơn hoặc tắt biểu mẫu, nhưng không được tự ý bật biểu mẫu.
    publicForm: { ...before.publicForm, ...after.publicForm, isEnabled: nextIsEnabled },
    entities: after.entities.map((entity) => {
      const oldEntity = before.entities.find((item) => item.entityName === entity.entityName);
      return {
        ...entity,
        ...(oldEntity?.business && !entity.business ? { business: oldEntity.business } : {}),
        ...(oldEntity?.printTemplate && !entity.printTemplate ? { printTemplate: oldEntity.printTemplate } : {}),
        ...(oldEntity?.booking && !entity.booking ? { booking: oldEntity.booking } : {}),
        ...(oldEntity?.groupAccess && !entity.groupAccess ? { groupAccess: oldEntity.groupAccess } : {}),
        fields: entity.fields.map((field) => {
          const old = oldEntity?.fields.find((item) => item.fieldName === field.fieldName);
          const documentConfig = {
            ...(old?.lineItems && field.dataType === "line_items" && !field.lineItems ? { lineItems: old.lineItems } : {}),
            ...(old?.formula && old.dataType === field.dataType && !field.formula ? { formula: old.formula } : {}),
          };
          if (field.isInternalOnly) {
            return { ...field, ...documentConfig, isPublic: false };
          }
          return { ...field, ...documentConfig, isPublic: old ? old.isPublic : false };
        }),
      };
    }),
  };
}
