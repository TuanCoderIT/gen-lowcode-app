import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { AppSpecSchema, EntitySchema, FieldSchema, FieldTypeSchema, type AppSpec, type FieldSpec } from "@/lib/schemas/appSpecSchema";
import type { CopilotApproval } from "@/lib/schemas/appCopilotSchema";
import { DEFAULT_FIELD_COMPONENTS, validateAndNormalizeSemanticSpec } from "@/lib/schema-evolution/validateSemanticSpec";

const AppMetadata = AppSpecSchema.pick({
  appName: true, description: true, theme: true, locale: true, workflow: true, publicForm: true,
});
const EntityMetadata = EntitySchema.omit({ entityName: true, tableName: true, fields: true, publicRole: true });
const FieldMetadata = FieldSchema.omit({ fieldName: true });
const ChangesSchema = z.record(z.string(), z.json());
const OptionLabelsSchema = z.record(z.string(), z.string().trim().min(1));

export class CopilotChangeError extends Error {}

function parseChanges(json: string) {
  try {
    const changes = ChangesSchema.parse(JSON.parse(json));
    if (Object.keys(changes).length > 0) return changes;
  } catch {
    // Use the same user-facing message for invalid JSON and invalid metadata.
  }
  throw new CopilotChangeError("Đề xuất cần có ít nhất một thay đổi hợp lệ. Vui lòng yêu cầu trợ lý tạo lại đề xuất.");
}

function mergeMetadata<T extends object>(
  current: T, changes: z.infer<typeof ChangesSchema>, shape: z.ZodRawShape,
): T {
  const next: Record<string, unknown> = Object.fromEntries(Object.entries(current));
  for (const [key, value] of Object.entries(changes)) {
    if (!Object.hasOwn(shape, key)) {
      throw new CopilotChangeError(`Trợ lý chưa hỗ trợ thay đổi thuộc tính “${key}”.`);
    }
    if (value === null) delete next[key];
    else next[key] = value;
  }
  return next as T;
}

function checkOptions(field: FieldSpec) {
  if (field.relation || !["Select", "MultiSelect"].includes(field.component)) return;
  const options = field.options ?? [];
  const values = options.map(({ value }) => value.trim());
  if (!values.length || values.includes("") || new Set(values).size !== values.length) {
    throw new CopilotChangeError(`Trường “${field.label}” cần có danh sách lựa chọn với các mã khác nhau và không để trống.`);
  }
}

function withDefaultNewFieldComponent(value: unknown): unknown {
  const metadata = ChangesSchema.safeParse(value);
  if (!metadata.success) return value;
  const field = metadata.data;
  const dataType = FieldTypeSchema.safeParse(field.dataType);
  if (!dataType.success || FieldSchema.shape.component.safeParse(field.component).success) return value;

  const hasChoices = field.relation != null || (Array.isArray(field.options) && field.options.length > 0);
  const component = dataType.data === "string" && hasChoices ? "Select" : DEFAULT_FIELD_COMPONENTS[dataType.data];
  return { ...field, component };
}

function renameOptions(field: FieldSpec, changes: z.infer<typeof ChangesSchema>): FieldSpec {
  const labels = OptionLabelsSchema.parse(changes);
  const options = field.options ?? [];
  if (Object.keys(labels).some((value) => !options.some((option) => option.value === value))) {
    throw new CopilotChangeError(`Đề xuất đổi nhãn chứa mã lựa chọn chưa có trong trường “${field.label}”.`);
  }
  return { ...field, options: options.map((option) => Object.hasOwn(labels, option.value)
    ? { ...option, label: labels[option.value] } : option) };
}

function describeChanges(before: object, after: object) {
  const previous = new Map<string, unknown>(Object.entries(before));
  const next = new Map<string, unknown>(Object.entries(after));
  const changed = [...next].filter(([key, value]) => !isDeepStrictEqual(value, previous.get(key)));
  const updated = changed.map(([key, value]) => {
    const options = key === "options" ? FieldSchema.shape.options.safeParse(value) : null;
    if (options?.success && options.data) {
      return `Lựa chọn: ${options.data.map((option) => `${option.label} (${option.value})`).join(", ")}`;
    }
    return `${key} = ${JSON.stringify(value)}`;
  });
  const removed = [...previous.keys()].filter((key) => !next.has(key)).map((key) => `Bỏ ${key}`);
  return [...updated, ...removed].join(" · ");
}

export function prepareCopilotChanges(current: AppSpec, operations: CopilotApproval["operations"]) {
  let candidate = structuredClone(current);
  const previews = new Map<string, () => string>();

  for (const operation of operations) {
    const changes = parseChanges(operation.changesJson);
    const { entityName, fieldName } = operation;

    if (operation.operation === "update_app") {
      if (Object.hasOwn(changes, "publicForm")) {
        const publicForm = AppMetadata.shape.publicForm.unwrap().parse(changes.publicForm);
        if (publicForm.isEnabled === true && current.publicForm?.isEnabled !== true) {
          throw new CopilotChangeError("Hãy bật biểu mẫu công khai trong phần cài đặt chia sẻ.");
        }
        changes.publicForm = { ...candidate.publicForm, ...publicForm };
      }
      candidate = mergeMetadata(candidate, changes, AppMetadata.shape);
      previews.set("app", () => describeChanges(AppMetadata.parse(current), AppMetadata.parse(candidate)));
      continue;
    }

    const entity = candidate.entities.find((item) => item.entityName === entityName);
    if (operation.operation === "add_entity") {
      const fields = Array.isArray(changes.fields) ? changes.fields.map(withDefaultNewFieldComponent) : changes.fields;
      const added = EntitySchema.strict().parse({ ...changes, fields });
      if (!/^[A-Z][a-zA-Z0-9]*$/.test(added.entityName) || !/^[a-z][a-z0-9_]*$/.test(added.tableName) ||
        candidate.entities.some((item) => item.entityName.toLowerCase() === added.entityName.toLowerCase() || item.tableName === added.tableName)) {
        throw new CopilotChangeError("Tên hoặc mã bảng mới bị trùng hoặc sai định dạng.");
      }
      if (!added.fields.length || new Set(added.fields.map((field) => field.fieldName)).size !== added.fields.length) {
        throw new CopilotChangeError("Bảng mới cần có ít nhất một trường và các mã trường phải khác nhau.");
      }
      added.fields.forEach(checkOptions);
      added.fields = added.fields.map((field) => ({ ...field, isPublic: false }));
      candidate.entities.push(added);
      previews.set(`added:${added.entityName}`, () => `Thêm bảng ${added.displayName} · ${describeChanges({}, added)}`);
      continue;
    }

    if (!entity) throw new CopilotChangeError(`Không tìm thấy bảng “${entityName ?? ""}”.`);
    if (operation.operation === "update_entity") {
      const original = current.entities.find((item) => item.entityName === entityName);
      Object.assign(entity, EntityMetadata.parse(mergeMetadata(EntityMetadata.parse(entity), changes, EntityMetadata.shape)));
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) delete entity[key as keyof typeof entity];
      }
      if (original) previews.set(`entity:${entityName}`, () => {
        const description = describeChanges(EntityMetadata.parse(original), EntityMetadata.parse(entity));
        return description && `${entity.displayName} · ${description}`;
      });
      continue;
    }

    const index = entity.fields.findIndex((field) => field.fieldName === fieldName);
    if (operation.operation === "add_field") {
      const added = { ...FieldSchema.strict().parse(withDefaultNewFieldComponent(changes)), isPublic: false };
      if (entity.fields.some((field) => field.fieldName === added.fieldName)) {
        throw new CopilotChangeError(`Trường “${added.fieldName}” đã tồn tại trong bảng “${entity.displayName}”.`);
      }
      checkOptions(added);
      entity.fields.push(added);
      previews.set(`field:${entityName}:${added.fieldName}`, () => {
        const field = entity.fields.find((item) => item.fieldName === added.fieldName)!;
        return `${entity.displayName} · Thêm trường ${field.label} · ${describeChanges({}, field)}`;
      });
      continue;
    }

    const field = entity.fields[index];
    if (!field) throw new CopilotChangeError(`Không tìm thấy trường “${fieldName ?? ""}” trong bảng “${entity.displayName}”.`);
    if (operation.operation === "update_field") {
      if (Object.hasOwn(changes, "fieldName")) {
        if (changes.fieldName !== field.fieldName) {
          throw new CopilotChangeError(`Không thể đổi mã của trường “${field.label}”. Hãy giữ mã “${field.fieldName}”.`);
        }
        delete changes.fieldName;
      }
      if (Object.hasOwn(changes, "isPublic") && changes.isPublic !== false) {
        throw new CopilotChangeError("Hãy mở quyền thu thập trường trong phần cài đặt biểu mẫu công khai.");
      }
    }
    const next = operation.operation === "rename_options"
      ? renameOptions(field, changes)
      : FieldSchema.parse(mergeMetadata(field, changes, FieldMetadata.shape));
    if (next.isInternalOnly) next.isPublic = false;
    if (operation.operation === "rename_options" || ["component", "options", "relation"].some((key) => Object.hasOwn(changes, key))) {
      checkOptions(next);
    }
    entity.fields[index] = next;
    const original = current.entities.find((item) => item.entityName === entityName)?.fields.find((item) => item.fieldName === fieldName);
    if (original) previews.set(`field:${entityName}:${fieldName}`, () => {
      const description = describeChanges(original, entity.fields[index]);
      return description && `${entity.displayName} · ${entity.fields[index].label} · ${description}`;
    });
  }

  const spec = AppSpecSchema.parse(candidate);
  const previousWarnings = new Set(validateAndNormalizeSemanticSpec(current).warnings);
  const newWarnings = validateAndNormalizeSemanticSpec(spec).warnings.filter((warning) => !previousWarnings.has(warning));
  if (newWarnings.length) throw new CopilotChangeError(`Đề xuất chưa hợp lệ. ${newWarnings.join(" ")}`);
  const preview = [...previews.values()].map((describe) => describe()).filter(Boolean);
  if (isDeepStrictEqual(current, spec) || !preview.length) {
    throw new CopilotChangeError("Cấu hình ứng dụng đã khớp với đề xuất này.");
  }
  return { spec, preview };
}
