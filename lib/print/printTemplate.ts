import type { AppSpec, EntitySpec, FieldSpec, LineItemColumn, PrintTemplate } from "@/lib/schemas/appSpecSchema";
import { formatCurrency, formatDate, getIntlLocale } from "@/lib/utils/formatLocale";

const numericTypes = new Set(["number", "currency", "rating"]);
export const canPrintField = (field: FieldSpec) => !["file", "signature", "vietqr", "location", "line_items"].includes(field.dataType);
export const canPrintTotal = (field: FieldSpec) => numericTypes.has(field.dataType) && !field.relation;

export function defaultPrintTemplate(entity: EntitySpec, items = entity.fields.find((field) => field.lineItems)): PrintTemplate {
  const visibleFields = entity.fields.filter((field) => field.displayInTable !== false && !field.isInternalOnly);
  const totals = visibleFields.filter((field) => field.formula && canPrintTotal(field)).slice(0, 8);
  return {
    enabled: true,
    title: entity.displayName,
    paper: "a4",
    headerFields: visibleFields.filter((field) => canPrintField(field) && !totals.includes(field)).slice(0, 8).map((field) => field.fieldName),
    totalFields: totals.map((field) => field.fieldName),
    ...(items?.lineItems ? { lineItems: { field: items.fieldName, columns: items.lineItems.columns.map((column) => column.fieldName) } } : {}),
  };
}

export function getPrintTemplate(entity: EntitySpec): PrintTemplate | undefined {
  if (entity.printTemplate) return entity.printTemplate.enabled ? entity.printTemplate : undefined;
  return entity.fields.some((field) => field.lineItems) ? defaultPrintTemplate(entity) : undefined;
}

export function validatePrintTemplate(entity: EntitySpec, template: PrintTemplate): string | undefined {
  if (!template.title.trim()) return "Nhập tiêu đề phiếu in.";
  if (!template.enabled) return;
  const byName = new Map(entity.fields.map((field) => [field.fieldName, field]));
  const fields = [...template.headerFields, ...template.totalFields];
  if (fields.length === 0 && !template.lineItems) return "Chọn ít nhất một trường hoặc một bảng dòng để in.";
  if (new Set(fields).size !== fields.length) return "Mỗi trường chỉ được chọn một lần.";
  if (template.headerFields.some((name) => !byName.has(name) || !canPrintField(byName.get(name)!))) {
    return "Có trường thông tin không còn tồn tại hoặc không thể in.";
  }
  if (template.totalFields.some((name) => !byName.has(name) || !canPrintTotal(byName.get(name)!))) {
    return "Mục tổng kết chỉ chấp nhận trường kiểu số hoặc tiền tệ.";
  }
  if (template.lineItems) {
    const { field, columns } = template.lineItems;
    const source = byName.get(field)?.lineItems?.columns;
    if (!source || new Set(columns).size !== columns.length || columns.some((name) => !source.some((column) => column.fieldName === name))) {
      return "Bảng dòng hoặc danh sách cột cần in không hợp lệ.";
    }
  }
}

type PrintField = FieldSpec | LineItemColumn;
export type PrintValue = { field: PrintField; value: unknown };
type Relation = NonNullable<PrintField["relation"]>;
type Row = Record<string, unknown>;

export function getPrintValues(entity: EntitySpec, template: PrintTemplate, data: Row) {
  const fields = new Map(entity.fields.map((field) => [field.fieldName, field]));
  const select = (names: string[]) => names.flatMap((name) => {
    const field = fields.get(name);
    return field ? [{ field, value: data[name] }] : [];
  });
  const items = template.lineItems;
  const source = items ? fields.get(items.field)?.lineItems : undefined;
  const columns = items?.columns.flatMap((name) => source?.columns.find((column) => column.fieldName === name) ?? []) ?? [];
  const rawRows = items ? data[items.field] : undefined;
  const rows = Array.isArray(rawRows) ? rawRows.flatMap((row: unknown) =>
    row && typeof row === "object" && !Array.isArray(row)
      ? [columns.map((field) => ({ field, value: (row as Row)[field.fieldName] }))]
      : []) : [];
  return { header: select(template.headerFields), totals: select(template.totalFields), columns, rows };
}

export function formatPrintValue(
  { field, value }: PrintValue, locale: AppSpec["locale"],
  lookup: (relation: Relation, id: string) => string | undefined
): string {
  if (value === undefined || value === null || value === "") return "—";
  if (field.relation) return typeof value === "string" ? lookup(field.relation, value) ?? "—" : "—";
  const options = "options" in field ? field.options : undefined;
  const formatOption = (item: unknown) => options?.find((option) => option.value === item)?.label
    ?? (typeof item === "string" || typeof item === "number" ? String(item) : "");
  if (Array.isArray(value)) return value.map(formatOption).filter(Boolean).join(", ") || "—";
  if (field.dataType === "boolean") return value === true ? "Có" : value === false ? "Không" : "—";
  if (typeof value !== "number" && typeof value !== "string") return "—";
  if (field.dataType === "currency") return formatCurrency(value, locale);
  if (field.dataType === "date") return formatDate(value, locale);
  if (numericTypes.has(field.dataType) && Number.isFinite(Number(value))) {
    return new Intl.NumberFormat(getIntlLocale(locale), { maximumFractionDigits: 6 }).format(Number(value));
  }
  return formatOption(value) || "—";
}
