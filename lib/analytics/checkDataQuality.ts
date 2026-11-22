import { FieldSpec } from "@/lib/schemas/appSpecSchema";

export interface QualityRecord {
  id: string;
  [key: string]: unknown;
}

export type DataQualityIssueKind =
  | "required"
  | "type"
  | "select"
  | "duplicate";

export interface DataQualityIssue {
  recordId: string;
  fieldName?: string;
  fieldLabel?: string;
  kind: DataQualityIssueKind;
  severity: "error" | "warning";
  message: string;
}

export interface DataQualityReport {
  score: number;
  totalRecords: number;
  completeChecks: number;
  totalChecks: number;
  issues: DataQualityIssue[];
  duplicateRecordIds: string[];
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "";

const isValidNumber = (value: unknown) => {
  if (typeof value === "number") return Number.isFinite(value);
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value));
};

const isValidDate = (value: unknown) => {
  if (isEmpty(value)) return false;
  const parsed = new Date(String(value));
  return !Number.isNaN(parsed.getTime());
};

const getValueKey = (record: QualityRecord, fields: FieldSpec[]) =>
  fields
    .map((field) => `${field.fieldName}:${String(record[field.fieldName] ?? "").trim()}`)
    .join("|");

export function checkDataQuality(
  fields: FieldSpec[],
  records: QualityRecord[]
): DataQualityReport {
  const issues: DataQualityIssue[] = [];
  let completeChecks = 0;
  let totalChecks = 0;

  for (const record of records) {
    for (const field of fields) {
      const value = record[field.fieldName];
      const empty = isEmpty(value);
      const optionalEmpty = empty && !field.required;
      let valid = optionalEmpty;

      if (empty && field.required) {
        issues.push({
          recordId: record.id,
          fieldName: field.fieldName,
          fieldLabel: field.label,
          kind: "required",
          severity: "error",
          message: `${field.label} là trường bắt buộc nhưng đang để trống.`,
        });
      } else if (!empty && (field.dataType === "number" || field.component === "NumberInput")) {
        valid = isValidNumber(value);
        if (!valid) {
          issues.push({
            recordId: record.id,
            fieldName: field.fieldName,
            fieldLabel: field.label,
            kind: "type",
            severity: "error",
            message: `${field.label} phải là một giá trị số hợp lệ.`,
          });
        }
      } else if (!empty && (field.dataType === "date" || field.component === "DatePicker")) {
        valid = isValidDate(value);
        if (!valid) {
          issues.push({
            recordId: record.id,
            fieldName: field.fieldName,
            fieldLabel: field.label,
            kind: "type",
            severity: "error",
            message: `${field.label} phải là một ngày hợp lệ.`,
          });
        }
      } else if (!empty && field.component === "Select" && field.options?.length) {
        valid = field.options.some((option) => option.value === String(value));
        if (!valid) {
          issues.push({
            recordId: record.id,
            fieldName: field.fieldName,
            fieldLabel: field.label,
            kind: "select",
            severity: "error",
            message: `${field.label} đang có giá trị không nằm trong danh sách lựa chọn.`,
          });
        }
      } else if (!empty) {
        valid = true;
      }

      totalChecks += 1;
      if (valid) completeChecks += 1;
    }
  }

  const recordsByKey = new Map<string, QualityRecord[]>();
  for (const record of records) {
    if (fields.every((field) => isEmpty(record[field.fieldName]))) continue;
    const key = getValueKey(record, fields);
    const matchingRecords = recordsByKey.get(key) || [];
    matchingRecords.push(record);
    recordsByKey.set(key, matchingRecords);
  }

  const duplicateRecordIds = new Set<string>();
  for (const matchingRecords of recordsByKey.values()) {
    if (matchingRecords.length < 2) continue;
    for (const record of matchingRecords) {
      duplicateRecordIds.add(record.id);
      issues.push({
        recordId: record.id,
        kind: "duplicate",
        severity: "warning",
        message: "Bản ghi có dữ liệu trùng với một bản ghi khác.",
      });
    }
  }

  return {
    score: totalChecks === 0 ? 100 : Math.round((completeChecks / totalChecks) * 100),
    totalRecords: records.length,
    completeChecks,
    totalChecks,
    issues,
    duplicateRecordIds: Array.from(duplicateRecordIds),
  };
}
