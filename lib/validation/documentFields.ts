import type { AppSpec, FieldFormula, FieldSpec, LineItemColumn } from "@/lib/schemas/appSpecSchema";

type Values = Record<string, unknown>;
type NumericField = { fieldName: string; label: string; dataType: string; formula?: FieldFormula; required?: boolean };
const numeric = (field?: NumericField) => field?.dataType === "number" || field?.dataType === "currency";
const blank = (value: unknown) => value === undefined || value === null || value === "" || Number.isNaN(value);
const asObject = (value: unknown): value is Values => Boolean(value && typeof value === "object" && !Array.isArray(value));

export const hasDocumentFields = (fields: FieldSpec[]) => fields.some((field) =>
  field.dataType === "line_items" || field.component === "LineItems" || field.lineItems || field.formula);
export const lineItemLimit = (field: FieldSpec) => field.lineItems?.maxRows ?? 100;
export const hasLineItemLookups = (field: FieldSpec) => Boolean(field.lineItems?.columns.some((column) => column.valueFrom));

export class DocumentFieldError extends Error {
  constructor(public readonly fieldName: string, message: string) {
    super(message);
  }
}

function asNumber(value: unknown) {
  if (typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value.trim())) value = Number(value);
  if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) {
    throw new Error("Giá trị số không hợp lệ hoặc vượt giới hạn.");
  }
  return value;
}

function calculate(formula: FieldFormula, operand: (value: FieldFormula["operands"][number]) => number, decimals: number) {
  const [a, b] = formula.operands.map(operand);
  let result: number;
  switch (formula.operation) {
    case "value": result = a; break;
    case "add": result = a + b; break;
    case "subtract": result = a - b; break;
    case "multiply": result = a * b; break;
    case "divide":
      if (b === 0) throw new Error("Không thể chia cho 0.");
      result = a / b;
      break;
  }
  const magnitude = asNumber(Math.abs(result));
  const scale = 10 ** (formula.decimals ?? decimals);
  const rounded = Math.round((magnitude + Number.EPSILON * magnitude) * scale);
  if (!Number.isSafeInteger(rounded)) throw new Error("Kết quả vượt giới hạn độ chính xác.");
  return Math.sign(result) * rounded / scale;
}

function computeScope(
  fields: NumericField[], values: Values, preview: boolean,
  sum?: (items: string, column: string) => number
) {
  const byName = new Map(fields.map((field) => [field.fieldName, field]));
  const active = new Set<string>();
  const calculated = new Map<string, number>();
  const resolve = (name: string): number => {
    const field = byName.get(name);
    if (!numeric(field) || !field) throw new Error("Công thức tham chiếu trường không phải kiểu số.");
    const cached = calculated.get(name);
    if (cached !== undefined) return cached;
    if (!field.formula) return blank(values[name]) && !field.required ? 0 : asNumber(values[name]);
    if (active.has(name)) throw new Error("Công thức tham chiếu vòng.");
    active.add(name);
    try {
      const result = calculate(field.formula, (part) => {
        if (part.kind === "number") return part.value;
        if (part.kind === "field") return resolve(part.field);
        if (sum) return sum(part.items, part.column);
        throw new Error("Phép tính tổng chỉ được dùng ở cấp chứng từ.");
      }, field.dataType === "currency" ? 0 : 6);
      calculated.set(name, result);
      return result;
    } finally {
      active.delete(name);
    }
  };
  for (const field of fields) {
    if (!field.formula) continue;
    delete values[field.fieldName];
    try {
      values[field.fieldName] = resolve(field.fieldName);
    } catch (error) {
      if (!preview) throw new DocumentFieldError(field.fieldName,
        `${field.label}: ${error instanceof Error ? error.message : "Không thể tính."}`);
    }
  }
}

function parseColumn(column: LineItemColumn, raw: unknown) {
  if (blank(raw)) {
    if (column.required) throw new Error(`${column.label} là bắt buộc.`);
    return undefined;
  }
  if (column.dataType === "string") {
    if (typeof raw !== "string" || !raw.trim() || raw.length > 1000) throw new Error(`${column.label} không hợp lệ.`);
    return raw.trim();
  }
  const value = asNumber(raw);
  if ((column.min !== undefined && value < column.min) || (column.max !== undefined && value > column.max)) {
    throw new Error(`${column.label} nằm ngoài giới hạn cho phép.`);
  }
  return value;
}

export function readLineItemSourceValue(column: LineItemColumn, raw: unknown): number | undefined {
  try {
    const value = parseColumn(column, raw);
    return typeof value === "number" ? value : undefined;
  } catch {
    return undefined;
  }
}

function isActive(field: FieldSpec, values: Values) {
  const condition = field.visibleWhen;
  if (!condition) return true;
  const match = String(values[condition.fieldName] ?? "") === String(condition.value ?? "");
  return condition.operator === "equals" ? match : !match;
}

export function prepareDocumentData(fields: FieldSpec[], input: Values, preview = false): Values {
  if (!hasDocumentFields(fields)) return input;
  const result = { ...input };
  const lists = new Map<string, Values[]>();
  const numericInputs = new Set(fields.flatMap((field) =>
    field.formula?.operands.flatMap((operand) => operand.kind === "field" ? [operand.field] : []) ?? []));
  for (const field of fields) {
    if (numeric(field) && !field.required && !field.formula && numericInputs.has(field.fieldName) &&
      Object.hasOwn(input, field.fieldName) && blank(input[field.fieldName])) result[field.fieldName] = 0;
  }
  for (const field of fields) {
    if (!field.lineItems) continue;
    const value = input[field.fieldName];
    const raw = blank(value) ? [] : value;
    try {
      if (!Array.isArray(raw) || raw.length > lineItemLimit(field) || (!preview && field.required && isActive(field, input) && raw.length === 0)) {
        throw new Error(field.required
          ? `Cần từ 1 đến ${lineItemLimit(field)} dòng.`
          : `Cho phép tối đa ${lineItemLimit(field)} dòng.`);
      }
      const ids = new Set<string>();
      const rows = raw.map((row, index) => {
        if (!asObject(row)) throw new Error(`Dòng ${index + 1} không hợp lệ.`);
        if (typeof row.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(row.id) || ids.has(row.id)) {
          throw new Error(`Dòng ${index + 1} có mã thiếu hoặc bị lặp.`);
        }
        ids.add(row.id);
        const parsed: Values = { id: row.id };
        try {
          for (const column of field.lineItems!.columns) {
            if (column.formula) continue;
            const value = preview ? row[column.fieldName] : parseColumn(column, row[column.fieldName]);
            if (value !== undefined) parsed[column.fieldName] = value;
          }
          computeScope(field.lineItems!.columns, parsed, preview);
        } catch (error) {
          throw new Error(`Dòng ${index + 1} · ${error instanceof Error ? error.message : "Dữ liệu không hợp lệ."}`);
        }
        return parsed;
      });
      lists.set(field.fieldName, rows);
      result[field.fieldName] = rows;
    } catch (error) {
      if (!preview) throw new DocumentFieldError(field.fieldName,
        `${field.label}: ${error instanceof Error ? error.message : "Dữ liệu không hợp lệ."}`);
    }
  }
  computeScope(fields, result, preview, (list, column) => {
    const rows = lists.get(list);
    if (!rows) throw new Error("Không tìm thấy bảng dòng của phép tính tổng.");
    return rows.reduce((total, row) => total + (blank(row[column]) ? 0 : asNumber(row[column])), 0);
  });
  return result;
}

export function validateDocumentFields(spec: AppSpec): string[] {
  const issues: string[] = [];
  for (const entity of spec.entities) {
    if (!hasDocumentFields(entity.fields)) continue;
    const report = (label: string, message: string) => issues.push(`${entity.displayName} · ${label}: ${message}`);
    const checkScope = (fields: NumericField[], allowSum: boolean) => {
      const byName = new Map(fields.map((field) => [field.fieldName, field]));
      const visited = new Set<string>();
      const active = new Set<string>();
      const visit = (field: NumericField) => {
        if (!field.formula || visited.has(field.fieldName)) return;
        if (active.has(field.fieldName)) {
          report(field.label, "Công thức tham chiếu vòng.");
          return;
        }
        active.add(field.fieldName);
        if (!numeric(field) || field.formula.operands.length !== (field.formula.operation === "value" ? 1 : 2)) {
          report(field.label, "Công thức cần trường số và đúng số toán hạng.");
        }
        for (const part of field.formula.operands) {
          if (part.kind === "field") {
            const input = byName.get(part.field);
            if (input && numeric(input)) visit(input);
            else report(field.label, `Không tìm thấy trường số "${part.field}".`);
          }
          if (part.kind === "sum") {
            const list = allowSum && entity.fields.find((item) => item.fieldName === part.items);
            if (!list || !numeric(list.lineItems?.columns.find((column) => column.fieldName === part.column))) {
              report(field.label, "Phép tính tổng cần tham chiếu đúng cột số của bảng dòng.");
            }
          }
        }
        active.delete(field.fieldName);
        visited.add(field.fieldName);
      };
      fields.forEach(visit);
    };
    checkScope(entity.fields, true);
    for (const field of entity.fields) {
      if ((field.dataType === "line_items") !== Boolean(field.lineItems) || (field.component === "LineItems") !== Boolean(field.lineItems)) {
        report(field.label, "Bảng dòng cần kiểu line_items, giao diện LineItems và cấu hình cột.");
      }
      if (field.formula && (field.relation || field.options?.length || !["NumberInput", "CurrencyInput"].includes(field.component))) {
        report(field.label, "Trường tính toán cần giao diện số hoặc tiền tệ.");
      }
      if (!field.lineItems) continue;
      if (field.relation || field.options?.length) report(field.label, "Khai báo liên kết trên từng cột của bảng dòng.");
      const names = new Set<string>(["id", "__proto__", "constructor", "prototype"]);
      for (const column of field.lineItems.columns) {
        if (names.has(column.fieldName)) report(column.label, "Tên cột bị trùng hoặc được dành riêng.");
        names.add(column.fieldName);
        if (column.min !== undefined && column.max !== undefined && column.min > column.max) report(column.label, "Giới hạn nhỏ nhất lớn hơn lớn nhất.");
        if (column.valueFrom) {
          const { relationColumn, sourceField } = column.valueFrom;
          const relation = field.lineItems.columns.find((item) => item.fieldName === relationColumn && !item.formula)?.relation;
          const source = spec.entities.find((item) => item.entityName === relation?.targetEntity)?.fields.find((item) => item.fieldName === sourceField);
          if (!numeric(column) || column.relation || column.formula || !numeric(source)) {
            report(column.label, "Tự điền cần cột số hoặc tiền tệ và trường nguồn kiểu số hoặc tiền tệ từ một cột liên kết trong cùng dòng.");
          }
        }
        if (!column.relation) continue;
        const target = spec.entities.find((item) => item.entityName === column.relation?.targetEntity);
        if (column.dataType !== "string" || !target || target.entityName.startsWith("__") ||
          !target.fields.some((item) => item.fieldName === column.relation?.displayField)) {
          report(column.label, "Liên kết cần trỏ đến một trường hiển thị hợp lệ.");
        }
      }
      checkScope(field.lineItems.columns, false);
    }
  }
  return issues;
}
