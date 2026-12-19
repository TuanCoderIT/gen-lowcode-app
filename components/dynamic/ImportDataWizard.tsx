"use client";

import React, { useState, useTransition, useMemo } from "react";
import * as XLSX from "xlsx";
import { EntitySpec } from "@/lib/schemas/appSpecSchema";
import { buildRuntimeZodSchema } from "@/lib/validation/buildRuntimeZod";
import { hasLineItemLookups, prepareDocumentData } from "@/lib/validation/documentFields";
import { bulkImportRecordsAction } from "@/server/actions/runtimeActions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  FileText,
} from "lucide-react";

interface ImportDataWizardProps {
  appId: string;
  entity: EntitySpec;
  onSuccess?: (count: number) => void;
  trigger?: React.ReactNode;
}

type WizardStep = "upload" | "mapping" | "preview";

interface InvalidRowItem {
  rowIndex: number;
  data: Record<string, unknown>;
  errors: string[];
}

export const ImportDataWizard: React.FC<ImportDataWizardProps> = ({
  appId,
  entity,
  onSuccess,
  trigger,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<WizardStep>("upload");
  const [fileName, setFileName] = useState("");
  const [fileRows, setFileRows] = useState<Record<string, unknown>[]>([]);
  const [fileColumns, setFileColumns] = useState<string[]>([]);
  // Mapping: fieldName -> fileColumn (or "" for skip)
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [previewTab, setPreviewTab] = useState<"valid" | "invalid">("valid");
  const [importStatus, setImportStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const resetState = () => {
    setStep("upload");
    setFileName("");
    setFileRows([]);
    setFileColumns([]);
    setColumnMapping({});
    setPreviewTab("valid");
    setImportStatus(null);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      resetState();
    }
  };

  // Step 1: Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setImportStatus(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const buffer = event.target?.result as ArrayBuffer;
        const workbook = XLSX.read(new Uint8Array(buffer), { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          setImportStatus({
            type: "error",
            message: "File không chứa bất kỳ bảng tính (sheet) nào",
          });
          return;
        }

        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(
          worksheet,
          { defval: "" }
        );

        if (!rawJson.length) {
          setImportStatus({
            type: "error",
            message: "Bảng tính không có dữ liệu hàng nào",
          });
          return;
        }

        const cols = Object.keys(rawJson[0]);
        setFileColumns(cols);
        setFileRows(rawJson);

        // Auto-detect column mapping
        const initialMapping: Record<string, string> = {};
        entity.fields.forEach((field) => {
          const lowerName = field.fieldName.toLowerCase();
          const lowerLabel = field.label.toLowerCase();

          const exactMatch = cols.find(
            (c) =>
              c.toLowerCase() === lowerName ||
              c.toLowerCase() === lowerLabel ||
              c.toLowerCase().replace(/[\s_]+/g, "") ===
                lowerName.replace(/[\s_]+/g, "")
          );

          if (exactMatch) {
            initialMapping[field.fieldName] = exactMatch;
          } else {
            initialMapping[field.fieldName] = "";
          }
        });

        setColumnMapping(initialMapping);
        setStep("mapping");
      } catch (err: unknown) {
        console.error("Excel parse error:", err);
        setImportStatus({
          type: "error",
          message: "Không thể đọc nội dung file. Vui lòng kiểm tra định dạng.",
        });
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // Step 3: Compute valid & invalid rows based on mapping and Zod validation
  const validationResults = useMemo(() => {
    if (step !== "preview" || !fileRows.length) {
      return { validRows: [], invalidRows: [] };
    }

    const hasCatalogValues = entity.fields.some(hasLineItemLookups);
    const schema = buildRuntimeZodSchema(hasCatalogValues
      ? entity.fields.filter((field) => !field.formula)
      : entity.fields);
    const validRows: Record<string, unknown>[] = [];
    const invalidRows: InvalidRowItem[] = [];

    fileRows.forEach((row, index) => {
      // Map file row to entity fieldNames
      const mappedRecord: Record<string, unknown> = {};
      entity.fields.forEach((field) => {
        const fileCol = columnMapping[field.fieldName];
        if (fileCol && row[fileCol] !== undefined) {
          let val = row[fileCol];
          // Handle string trimming or type coercion for numbers/booleans if needed
          if (typeof val === "string") {
            val = val.trim();
          }
          mappedRecord[field.fieldName] = val;
        } else if (field.defaultValue !== undefined) {
          mappedRecord[field.fieldName] = field.defaultValue;
        }
      });

      let prepared: Record<string, unknown>;
      try {
        for (const field of entity.fields) {
          const value = mappedRecord[field.fieldName];
          if (field.lineItems && typeof value === "string" && value) {
            try {
              mappedRecord[field.fieldName] = JSON.parse(value) as unknown;
            } catch {
              throw new Error(`${field.label}: ô dữ liệu cần chứa mảng JSON.`);
            }
          }
        }
        // Catalog prices and dependent totals are resolved by the server before import.
        prepared = hasCatalogValues ? mappedRecord : prepareDocumentData(entity.fields, mappedRecord);
      } catch (error) {
        invalidRows.push({ rowIndex: index + 2, data: mappedRecord, errors: [error instanceof Error ? error.message : "Chứng từ không hợp lệ."] });
        return;
      }
      const parseResult = schema.safeParse(prepared);
      if (parseResult.success) {
        validRows.push(parseResult.data as Record<string, unknown>);
      } else {
        const errors = parseResult.error.issues.map(
          (issue) => `${issue.path.join(".") || "Dữ liệu"}: ${issue.message}`
        );
        invalidRows.push({
          rowIndex: index + 2, // 1-based index plus header row
          data: mappedRecord,
          errors,
        });
      }
    });

    return { validRows, invalidRows };
  }, [step, fileRows, columnMapping, entity.fields]);

  // Execute import
  const handleConfirmImport = () => {
    const { validRows } = validationResults;
    if (!validRows.length) return;

    startTransition(async () => {
      const res = await bulkImportRecordsAction(
        appId,
        entity.entityName,
        validRows
      );

      if (res.success && res.count) {
        setImportStatus({
          type: "success",
          message: `Nhập thành công ${res.count} bản ghi vào ${
            entity.displayName || entity.entityName
          }!`,
        });
        if (onSuccess) {
          onSuccess(res.count);
        }
        setTimeout(() => {
          handleOpenChange(false);
        }, 1500);
      } else {
        setImportStatus({
          type: "error",
          message: res.error || "Không thể nhập dữ liệu vào cơ sở dữ liệu",
        });
      }
    });
  };

  return (
    <>
      {trigger ? (
        <span onClick={() => handleOpenChange(true)}>{trigger}</span>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleOpenChange(true)}
          className="h-9 gap-1.5 border-slate-200/80 px-2 shadow-none sm:px-3 sm:text-sm dark:border-slate-700"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
          <span>Nhập<span className="sr-only sm:not-sr-only"> Excel/CSV</span></span>
        </Button>
      )}

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-6">
          <DialogHeader className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                  Nhập dữ liệu Excel/CSV vào{" "}
                  {entity.displayName || entity.entityName}
                </DialogTitle>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Kiểm tra tính hợp lệ của từng dòng trước khi nạp vào hệ thống
                </p>
              </div>
            </div>

            {/* Stepper indicator */}
            <div className="flex items-center gap-2 mt-4 text-xs font-medium">
              <span
                className={`px-2.5 py-1 rounded-md ${
                  step === "upload"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                1. Tải file
              </span>
              <span className="text-slate-300">→</span>
              <span
                className={`px-2.5 py-1 rounded-md ${
                  step === "mapping"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                2. Ánh xạ cột
              </span>
              <span className="text-slate-300">→</span>
              <span
                className={`px-2.5 py-1 rounded-md ${
                  step === "preview"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                3. Kiểm tra & Nhập
              </span>
            </div>
          </DialogHeader>

          {/* Body based on Step */}
          <div className="flex-1 overflow-y-auto py-4">
            {importStatus && (
              <div
                className={`mb-4 p-3 rounded-lg text-xs flex items-center gap-2 ${
                  importStatus.type === "success"
                    ? "bg-green-50 text-green-700 border border-green-200 dark:bg-green-950/40 dark:text-green-300"
                    : "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300"
                }`}
              >
                {importStatus.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{importStatus.message}</span>
              </div>
            )}

            {/* Step 1: Upload */}
            {step === "upload" && (
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-xl p-8 text-center hover:border-blue-400 transition-colors dark:border-slate-700">
                <Upload className="h-10 w-10 text-slate-400 mb-3" />
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Chọn tệp bảng tính (.xlsx, .xls hoặc .csv)
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Hệ thống sẽ đọc hàng tiêu đề và hỗ trợ bạn ghép cột tương ứng
                  với các trường dữ liệu của {entity.displayName || entity.entityName}.
                </p>

                <label className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg cursor-pointer hover:bg-blue-700 shadow-sm transition">
                  <FileText className="h-4 w-4" />
                  Chọn file từ máy tính
                  <input
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {/* Step 2: Mapping */}
            {step === "mapping" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 dark:bg-slate-800/60 dark:border-slate-700">
                  <span>
                    Tệp: <strong>{fileName}</strong> ({fileRows.length} dòng
                    dữ liệu)
                  </span>
                  <span>{fileColumns.length} cột phát hiện</span>
                </div>

                <div className="border border-slate-200/80 rounded-lg overflow-hidden dark:border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 text-left font-medium text-slate-600 dark:text-slate-300">
                          Trường dữ liệu đích
                        </th>
                        <th className="py-2.5 px-3 text-left font-medium text-slate-600 dark:text-slate-300">
                          Kiểu dữ liệu
                        </th>
                        <th className="py-2.5 px-3 text-left font-medium text-slate-600 dark:text-slate-300">
                          Bắt buộc
                        </th>
                        <th className="py-2.5 px-3 text-left font-medium text-slate-600 dark:text-slate-300">
                          Cột tương ứng từ file
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {entity.fields.map((field) => (
                        <tr key={field.fieldName}>
                          <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">
                            {field.label}
                            <span className="block text-xs font-mono text-slate-400">
                              {field.fieldName}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-500 font-mono text-xs">
                            {field.component}
                          </td>
                          <td className="py-2 px-3">
                            {field.required ? (
                              <span className="text-red-500 font-bold">* Có</span>
                            ) : (
                              <span className="text-slate-400">Không</span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            <select
                              value={columnMapping[field.fieldName] || ""}
                              onChange={(e) =>
                                setColumnMapping((prev) => ({
                                  ...prev,
                                  [field.fieldName]: e.target.value,
                                }))
                              }
                              className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200"
                            >
                              <option value="">-- Bỏ qua trường này --</option>
                              {fileColumns.map((col) => (
                                <option key={col} value={col}>
                                  {col}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Step 3: Preview & Validation */}
            {step === "preview" && (
              <div className="space-y-4">
                {/* Metric summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900 text-center">
                    <span className="text-xs text-slate-500">
                      Tổng số dòng
                    </span>
                    <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {fileRows.length}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20 text-center">
                    <span className="text-xs text-emerald-700 dark:text-emerald-400">
                      Hợp lệ (Sẵn sàng nạp)
                    </span>
                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {validationResults.validRows.length}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/50 dark:border-rose-900 dark:bg-rose-950/20 text-center">
                    <span className="text-xs text-rose-700 dark:text-rose-400">
                      Không hợp lệ (Lỗi)
                    </span>
                    <p className="text-lg font-bold text-rose-700 dark:text-rose-400">
                      {validationResults.invalidRows.length}
                    </p>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("valid")}
                    className={`pb-2 px-2 font-medium transition-colors border-b-2 ${
                      previewTab === "valid"
                        ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Dòng hợp lệ ({validationResults.validRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("invalid")}
                    className={`pb-2 px-2 font-medium transition-colors border-b-2 ${
                      previewTab === "invalid"
                        ? "border-rose-600 text-rose-700 dark:text-rose-400"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Dòng có lỗi ({validationResults.invalidRows.length})
                  </button>
                </div>

                {/* Table preview */}
                <div className="border border-slate-200 rounded-lg max-h-64 overflow-auto text-xs dark:border-slate-800">
                  {previewTab === "valid" ? (
                    validationResults.validRows.length === 0 ? (
                      <div className="p-6 text-center text-slate-400">
                        Không có dòng nào thỏa mãn toàn bộ luật kiểm tra (Zod)
                      </div>
                    ) : (
                      <table className="w-full">
                        <thead className="bg-slate-50 sticky top-0 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="p-2 text-left font-medium text-slate-600 dark:text-slate-300">
                              #
                            </th>
                            {entity.fields.slice(0, 5).map((f) => (
                              <th
                                key={f.fieldName}
                                className="p-2 text-left font-medium text-slate-600 dark:text-slate-300"
                              >
                                {f.label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {validationResults.validRows.slice(0, 50).map((row, idx) => (
                            <tr key={idx}>
                              <td className="p-2 text-slate-400 font-mono">
                                {idx + 1}
                              </td>
                              {entity.fields.slice(0, 5).map((f) => (
                                <td
                                  key={f.fieldName}
                                  className="p-2 text-slate-700 dark:text-slate-300 truncate max-w-[150px]"
                                >
                                  {String(row[f.fieldName] ?? "")}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )
                  ) : validationResults.invalidRows.length === 0 ? (
                    <div className="p-6 text-center text-slate-400">
                      Tuyệt vời! Không có dòng nào bị lỗi validation.
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead className="bg-slate-50 sticky top-0 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="p-2 text-left font-medium text-slate-600 dark:text-slate-300 w-16">
                            Dòng
                          </th>
                          <th className="p-2 text-left font-medium text-slate-600 dark:text-slate-300">
                            Lý do không hợp lệ
                          </th>
                          <th className="p-2 text-left font-medium text-slate-600 dark:text-slate-300">
                            Dữ liệu đọc được
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {validationResults.invalidRows.map((inv) => (
                          <tr key={inv.rowIndex} className="bg-rose-50/20">
                            <td className="p-2 text-rose-600 font-bold font-mono">
                              #{inv.rowIndex}
                            </td>
                            <td className="p-2 text-rose-600 space-y-0.5">
                              {inv.errors.map((err, eIdx) => (
                                <div key={eIdx}>• {err}</div>
                              ))}
                            </td>
                            <td className="p-2 text-slate-500 font-mono text-xs truncate max-w-[200px]">
                              {JSON.stringify(inv.data)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Dialog Footer Actions */}
          <div className="border-t border-slate-100 pt-3 flex items-center justify-between dark:border-slate-800">
            {step === "upload" && (
              <div className="w-full flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenChange(false)}
                >
                  Hủy bỏ
                </Button>
              </div>
            )}

            {step === "mapping" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep("upload")}
                  className="text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Quay lại chọn file
                </Button>
                <Button
                  size="sm"
                  onClick={() => setStep("preview")}
                  className="bg-blue-600 text-white text-xs hover:bg-blue-700"
                >
                  Tiếp tục kiểm tra
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </>
            )}

            {step === "preview" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep("mapping")}
                  className="text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Sửa ánh xạ cột
                </Button>
                <Button
                  size="sm"
                  disabled={
                    isPending || validationResults.validRows.length === 0
                  }
                  onClick={handleConfirmImport}
                  className="bg-emerald-600 text-white text-xs hover:bg-emerald-700"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      Đang nhập {validationResults.validRows.length} bản ghi...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                      Xác nhận nhập {validationResults.validRows.length} bản ghi
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
