import type { AppSpec, EntitySpec, GroupAccess } from "@/lib/schemas/appSpecSchema";

export function isMembershipTable(spec: Pick<AppSpec, "entities">, entityName: string) {
  return spec.entities.some((entity) => entity.groupAccess?.membershipEntity === entityName);
}

export function isGroupPrivate(spec: Pick<AppSpec, "entities">, entityName: string) {
  return isMembershipTable(spec, entityName) || spec.entities.some((entity) => entity.entityName === entityName && entity.groupAccess);
}

export function validateGroupAccess(spec: AppSpec, entity: EntitySpec, config: GroupAccess) {
  const registry = spec.entities.find((item) => item.entityName === config.membershipEntity);
  if (!registry || registry === entity || registry.entityName.startsWith("__") || registry.groupAccess || registry.booking) {
    return "Chọn bảng ghi danh riêng để quản lý thành viên của nhóm.";
  }
  const member = registry.fields.find((field) => field.fieldName === config.membershipUserField);
  const membershipGroup = registry.fields.find((field) => field.fieldName === config.membershipGroupField);
  const groupTarget = config.groupField === "id" ? entity.entityName
    : entity.fields.find((field) => field.fieldName === config.groupField)?.relation?.targetEntity;
  if (member?.dataType !== "string" || member.relation || member.fieldName !== registry.business?.access?.assignmentField) {
    return "Trường tài khoản cần được chọn trong mục Phân công bản ghi của bảng ghi danh.";
  }
  if (!groupTarget || membershipGroup?.relation?.targetEntity !== groupTarget ||
    !spec.entities.some((item) => item.entityName === groupTarget && !item.entityName.startsWith("__"))) {
    return "Trường nhóm của bản ghi và bảng ghi danh phải liên kết cùng một bảng nhóm.";
  }
  if (config.groupField === "id" && config.restrictEditors) return "Bảng nhóm chỉ giới hạn quyền xem của người dùng cuối.";
}
