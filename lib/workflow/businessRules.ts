import type { AppSpec, BusinessAction, BusinessRules, EntitySpec, FieldSpec } from "@/lib/schemas/appSpecSchema";

const numericTypes = new Set(["number", "currency", "rating"]);
const roleLevel = { VIEWER: 0, EDITOR: 1, ADMIN: 2, OWNER: 3 };

export function canRunBusinessAction(role: keyof typeof roleLevel, action: BusinessAction) {
  return roleLevel[role] >= roleLevel[action.minimumRole];
}

export function withBusinessDefaults(data: Record<string, unknown>, rules?: BusinessRules) {
  return Object.assign(
    Object.fromEntries((rules?.managedFields ?? []).map(({ field, initialValue }) => [field, initialValue])),
    data
  );
}

export function businessConditionsMatch(action: BusinessAction, data: Record<string, unknown>) {
  return action.conditions.every(({ field, operator, value }) => {
    const actual = data[field];
    if (operator === "eq") return actual === value;
    if (operator === "ne") return actual !== undefined && actual !== value;
    if (typeof actual !== "number" || typeof value !== "number") return false;
    switch (operator) {
      case "gt": return actual > value;
      case "gte": return actual >= value;
      case "lt": return actual < value;
      case "lte": return actual <= value;
    }
  });
}

type Assignment = BusinessAction["updates"][number];

export function getStockTarget(spec: AppSpec, entity: EntitySpec, adjustment: NonNullable<BusinessAction["stockAdjustment"]>) {
  const items = entity.fields.find((field) => field.fieldName === adjustment.itemsField);
  const columns = items?.lineItems?.columns;
  const product = columns?.find((column) => column.fieldName === adjustment.productColumn);
  const quantity = columns?.find((column) => column.fieldName === adjustment.quantityColumn);
  const target = spec.entities.find((item) => item.entityName === product?.relation?.targetEntity);
  const stock = target?.fields.find((field) => field.fieldName === adjustment.stockField);
  return { product, quantity, target, stock };
}

export function getStockFields(spec: AppSpec, entityName: string) {
  const fields = new Set<string>();
  for (const entity of spec.entities) {
    for (const action of entity.business?.actions ?? []) {
      const adjustment = action.stockAdjustment;
      if (adjustment && getStockTarget(spec, entity, adjustment).target?.entityName === entityName) {
        fields.add(adjustment.stockField);
      }
    }
  }
  return fields;
}

export function businessAssignmentValues(
  assignments: Assignment[],
  source: Record<string, unknown>,
  recordId: string,
  userId: string
): Record<string, unknown> {
  return Object.fromEntries(assignments.map(({ field, value }) => {
    switch (value.kind) {
      case "literal": return [field, value.value];
      case "recordId": return [field, recordId];
      case "userId": return [field, userId];
      case "field":
        if (source[value.field] === undefined) throw new Error("Bản ghi nguồn thiếu dữ liệu để sao chép.");
        return [field, source[value.field]];
      case "calculate": {
        const number = source[value.field];
        if (typeof number !== "number") throw new Error("Bản ghi nguồn thiếu số để tính toán.");
        const result = value.operator === "add" ? number + value.operand
          : value.operator === "subtract" ? number - value.operand : number * value.operand;
        if (!Number.isFinite(result)) throw new Error("Kết quả tính toán vượt giới hạn cho phép.");
        return [field, result];
      }
    }
  }));
}

function acceptsLiteral(field: FieldSpec, value: unknown) {
  if (value === null || value === "") return !field.required;
  if (field.options?.length && !field.relation) return field.options.some((option) => option.value === value);
  if (numericTypes.has(field.dataType)) return typeof value === "number";
  if (field.dataType === "boolean") return typeof value === "boolean";
  return !["file", "signature", "vietqr", "location", "multiselect"].includes(field.dataType)
    && typeof value === "string";
}

export function validateBusinessRules(spec: AppSpec): string[] {
  const errors: string[] = [];
  const entities = new Map(spec.entities.map((entity) => [entity.entityName, entity]));
  for (const entity of spec.entities) {
    if (!entity.business) continue;
    const { actions, managedFields, access } = entity.business;
    const fields = new Map(entity.fields.map((field) => [field.fieldName, field]));
    const issue = (message: string) => errors.push(`${entity.displayName} — ${message}`);
    if (entity.entityName.startsWith("__")) issue("Bảng hệ thống không thể có hành động.");
    if (entities.size !== spec.entities.length || fields.size !== entity.fields.length) {
      issue("Tên bảng và trường phải duy nhất.");
    }
    if (new Set(actions.map((action) => action.id)).size !== actions.length) issue("Mã hành động bị trùng.");
    if (new Set(managedFields.map((item) => item.field)).size !== managedFields.length) issue("Trường được quản lý bị trùng.");
    if (access) {
      const field = fields.get(access.assignmentField);
      if (!field || field.dataType !== "string" || field.component !== "TextInput" || field.relation) {
        issue("Trường phân công phải là trường văn bản lưu mã thành viên.");
      }
      if (managedFields.some((item) => item.field === access.assignmentField)) {
        issue("Trường phân công được quản lý riêng với trường trạng thái.");
      }
    }
    for (const item of managedFields) {
      const field = fields.get(item.field);
      if (field?.formula || field?.lineItems) issue(`"${item.field}" không dùng làm trường được quản lý.`);
      if (!field || !acceptsLiteral(field, item.initialValue)) issue(`Giá trị khởi tạo của "${item.field}" không hợp lệ.`);
    }
    for (const action of actions) {
      const issueAction = (message: string) => issue(`"${action.label}": ${message}`);
      const validateAssignments = (target: EntitySpec, assignments: Assignment[]) => {
        const targetFields = new Map(target.fields.map((field) => [field.fieldName, field]));
        const stockFields = getStockFields(spec, target.entityName);
        if (new Set(targetFields.keys()).size !== target.fields.length) issueAction("Tên trường đích bị trùng.");
        if (new Set(assignments.map((item) => item.field)).size !== assignments.length) issueAction("Một trường được gán nhiều lần.");
        for (const { field, value } of assignments) {
          const destination = targetFields.get(field);
          if (!destination) {
            issueAction(`Không tìm thấy trường đích "${field}".`);
            continue;
          }
          if (destination.formula || destination.lineItems) {
            issueAction(`"${field}" được cập nhật qua dữ liệu đầu vào của chứng từ.`);
            continue;
          }
          if (stockFields.has(field) && (target === entity || action.related?.kind === "update")) {
            issueAction(`"${field}" chỉ được thay đổi bằng điều chỉnh tồn kho.`);
          }
          if (value.kind === "literal" && !acceptsLiteral(destination, value.value)) issueAction(`Giá trị của "${field}" không đúng kiểu.`);
          if (value.kind === "field" && fields.get(value.field)?.dataType !== destination.dataType) issueAction(`Không thể sao chép "${value.field}" vào "${field}".`);
          if (value.kind === "calculate" && (
            !numericTypes.has(fields.get(value.field)?.dataType ?? "") || !numericTypes.has(destination.dataType)
          )) issueAction("Phép tính yêu cầu trường số.");
          if ((value.kind === "recordId" || value.kind === "userId") && destination.dataType !== "string") issueAction("Mã bản ghi và mã người dùng yêu cầu trường văn bản.");
          if (value.kind === "recordId" && destination.relation && destination.relation.targetEntity !== entity.entityName) issueAction("Trường liên kết không trỏ về bảng nguồn.");
          if (field === target.business?.access?.assignmentField && value.kind !== "userId") issueAction("Hành động chỉ được gán bản ghi cho người đang thực hiện.");
        }
      };
      if (!action.updates.length && !action.related) issueAction("Cần ít nhất một thao tác ghi.");
      if (action.allowBatch && (action.related || action.stockAdjustment)) {
        issueAction("Hành động hàng loạt chỉ được cập nhật bản ghi đang chọn.");
      }
      if (action.stockAdjustment) {
        const { product, quantity, target, stock } = getStockTarget(spec, entity, action.stockAdjustment);
        if (!product?.relation || !quantity || quantity.dataType !== "number" || !target || target === entity ||
          target.entityName.startsWith("__") || stock?.dataType !== "number" || stock.formula || stock.relation ||
          target.business?.managedFields.some(({ field }) => field === stock.fieldName)) {
          issueAction("Cần chọn bảng dòng, cột liên kết sản phẩm, cột số lượng và trường tồn kho kiểu số ở bảng liên kết.");
        }
        const changesStatus = action.conditions.some((condition) =>
          condition.operator === "eq" && managedFields.some(({ field }) => field === condition.field) &&
          fields.get(condition.field)?.component === "Select" &&
          action.updates.some(({ field, value }) => field === condition.field && value.kind === "literal" && value.value !== condition.value));
        if (!changesStatus) issueAction("Chốt tồn cần điều kiện trạng thái ban đầu và một trạng thái đích khác. Thêm trạng thái vào mục Trường chỉ đổi qua hành động.");
      }
      for (const condition of action.conditions) {
        const field = fields.get(condition.field);
        if (!field || !acceptsLiteral({ ...field, required: false }, condition.value)
          || (!["eq", "ne"].includes(condition.operator) && typeof condition.value !== "number")) {
          issueAction(`Điều kiện cho "${condition.field}" không hợp lệ.`);
        }
      }
      validateAssignments(entity, action.updates);
      if (action.related) {
        const targetName = action.related.kind === "create" ? action.related.entityName
          : fields.get(action.related.relationField)?.relation?.targetEntity;
        const target = targetName ? entities.get(targetName) : undefined;
        if (!target || target.entityName.startsWith("__")) issueAction("Bảng đích hoặc quan hệ không hợp lệ.");
        else {
          validateAssignments(target, action.related.values);
          if (action.related.values.some(({ field }) => target.business?.managedFields.some((item) => item.field === field))) {
            issueAction("Trường được quản lý của bảng khác cần được thay đổi bằng hành động của chính bảng đó.");
          }
        }
      }
    }
  }
  return errors;
}
