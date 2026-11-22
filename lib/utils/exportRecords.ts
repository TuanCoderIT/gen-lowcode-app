import { FieldSpec } from "@/lib/schemas/appSpecSchema";

type ExportRecord = Record<string, unknown>;

function formatExportValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function escapeCsvValue(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function recordsToCsv(
  records: ExportRecord[],
  fields: FieldSpec[] = []
): string {
  const keys = fields.length
    ? fields.map((field) => field.fieldName)
    : Array.from(new Set(records.flatMap((record) => Object.keys(record))));
  const columns = fields.length
    ? fields.map((field) => ({ key: field.fieldName, label: field.label }))
    : keys.map((key) => ({ key, label: key }));

  const header = columns.map((column) => escapeCsvValue(column.label)).join(",");
  const rows = records.map((record) =>
    columns
      .map((column) => escapeCsvValue(formatExportValue(record[column.key])))
      .join(",")
  );

  return `\uFEFF${[header, ...rows].join("\r\n")}`;
}

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadRecordsAsCsv(
  records: ExportRecord[],
  fields: FieldSpec[] = [],
  filename = "du-lieu.csv"
) {
  downloadBlob(recordsToCsv(records, fields), filename, "text/csv;charset=utf-8");
}

export function downloadRecordsAsJson(
  records: ExportRecord[],
  filename = "du-lieu.json"
) {
  downloadBlob(
    JSON.stringify(records, null, 2),
    filename,
    "application/json;charset=utf-8"
  );
}
