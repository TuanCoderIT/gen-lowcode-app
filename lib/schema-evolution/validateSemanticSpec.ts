import type { AppSpec, FieldSpec, FieldType } from "@/lib/schemas/appSpecSchema";

export const DEFAULT_FIELD_COMPONENTS: Record<FieldType, FieldSpec["component"]> = {
  string: "TextInput",
  number: "NumberInput",
  boolean: "Checkbox",
  date: "DatePicker",
  textarea: "Textarea",
  currency: "CurrencyInput",
  phone: "PhoneInput",
  multiselect: "MultiSelect",
  rating: "Rating",
  address: "AddressInput",
  file: "FileUpload",
  signature: "SignaturePad",
  vietqr: "VietQRInput",
  location: "LocationPicker",
  line_items: "LineItems",
};

export interface SemanticValidationResult {
  spec: AppSpec;
  warnings: string[];
}

function normalizeFieldComponent(field: FieldSpec, entityName: string, warnings: string[]): FieldSpec {
  let component = field.component;

  if (field.dataType === "currency" && (component === "TextInput" || component === "NumberInput")) {
    component = "CurrencyInput";
  } else if (field.dataType === "date" && component === "TextInput") {
    component = "DatePicker";
  } else if (field.dataType === "boolean" && component === "TextInput") {
    component = "Checkbox";
  } else if (field.dataType === "file" && component !== "FileUpload") {
    component = "FileUpload";
  } else if (field.dataType === "signature" && component !== "SignaturePad") {
    component = "SignaturePad";
  }

  if (component !== field.component) {
    warnings.push(
      `Chuẩn hóa component của ${entityName}.${field.fieldName} từ ${field.component} sang ${component} cho khớp dataType=${field.dataType}.`
    );
    return { ...field, component };
  }
  return field;
}

function hasKanbanCapableField(spec: AppSpec): boolean {
  return spec.entities.some((entity) =>
    entity.fields.some(
      (field) =>
        field.component === "Select" &&
        Array.isArray(field.options) &&
        field.options.length >= 2 &&
        field.options.length <= 8
    )
  );
}

/**
 * Lớp hậu kiểm ngữ nghĩa thuần cho AppSpec do AI sinh ra trước khi lưu vào DB.
 * Tự động sửa các sai lệch cấu trúc/ngữ nghĩa phổ biến (component, relation, visibleWhen, kanban, workflow)
 * và trả về danh sách cảnh báo để theo dõi.
 */
export function validateAndNormalizeSemanticSpec(inputSpec: AppSpec): SemanticValidationResult {
  const warnings: string[] = [];

  const entityFieldMap = new Map<string, Set<string>>();
  for (const entity of inputSpec.entities) {
    entityFieldMap.set(
      entity.entityName,
      new Set(entity.fields.map((f) => f.fieldName))
    );
  }

  const normalizedEntities = inputSpec.entities.map((entity) => {
    const ownFields = entityFieldMap.get(entity.entityName) ?? new Set<string>();

    const normalizedFields = entity.fields.map((rawField) => {
      let field = normalizeFieldComponent(rawField, entity.entityName, warnings);

      if (field.relation) {
        const targetFields = entityFieldMap.get(field.relation.targetEntity);
        const validTarget =
          targetFields !== undefined && targetFields.has(field.relation.displayField);
        if (!validTarget) {
          warnings.push(
            `Gỡ relation không hợp lệ ở ${entity.entityName}.${field.fieldName} -> ${field.relation.targetEntity}.${field.relation.displayField}.`
          );
          const copy = { ...field };
          delete copy.relation;
          field = copy;
        }
      }

      if (field.visibleWhen) {
        const target = field.visibleWhen.fieldName;
        if (target === field.fieldName || !ownFields.has(target)) {
          warnings.push(
            `Gỡ visibleWhen không hợp lệ ở ${entity.entityName}.${field.fieldName} (tham chiếu "${target}").`
          );
          const copy = { ...field };
          delete copy.visibleWhen;
          field = copy;
        }
      }

      return field;
    });

    return { ...entity, fields: normalizedFields };
  });

  let nextSpec: AppSpec = { ...inputSpec, entities: normalizedEntities };

  if (nextSpec.workflow) {
    const wf = nextSpec.workflow;
    const statusFieldSpec = normalizedEntities
      .flatMap((e) => e.fields)
      .find(
        (f) =>
          f.fieldName === wf.statusField &&
          f.component === "Select" &&
          Array.isArray(f.options) &&
          f.options.length > 0
      );

    if (!statusFieldSpec || !statusFieldSpec.options) {
      warnings.push(
        `Gỡ workflow vì statusField "${wf.statusField}" không phải trường Select có options hợp lệ.`
      );
      const copy = { ...nextSpec };
      delete copy.workflow;
      nextSpec = copy;
    } else {
      const validValues = new Set(statusFieldSpec.options.map((o) => o.value));
      const validTransitions = wf.transitions.filter(
        (t) => validValues.has(t.from) && validValues.has(t.to)
      );
      if (validTransitions.length !== wf.transitions.length) {
        warnings.push("Đã loại bỏ các transition workflow tham chiếu trạng thái không tồn tại.");
      }
      if (validTransitions.length === 0) {
        const copy = { ...nextSpec };
        delete copy.workflow;
        nextSpec = copy;
      } else {
        nextSpec = { ...nextSpec, workflow: { ...wf, transitions: validTransitions } };
      }
    }
  }

  if (nextSpec.savedViews) {
    const kanbanAllowed = hasKanbanCapableField(nextSpec);
    if (!kanbanAllowed) {
      let changed = false;
      const defaultView =
        nextSpec.savedViews.defaultView === "kanban"
          ? ((changed = true), "table" as const)
          : nextSpec.savedViews.defaultView;
      const items = nextSpec.savedViews.items.map((item) =>
        item.viewMode === "kanban" ? ((changed = true), { ...item, viewMode: "table" as const }) : item
      );
      if (changed) {
        warnings.push(
          "Hạ chế độ Kanban về Table vì chưa có trường Select trạng thái (2-8 lựa chọn) phù hợp."
        );
        nextSpec = {
          ...nextSpec,
          savedViews: { ...nextSpec.savedViews, defaultView, items },
        };
      }
    }
  }

  return { spec: nextSpec, warnings };
}
