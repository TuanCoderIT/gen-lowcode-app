"use client";

import React, { useMemo } from "react";
import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import { FieldSpec } from "@/lib/schemas/appSpecSchema";
import {
  checkDataQuality,
  QualityRecord,
} from "@/lib/analytics/checkDataQuality";

interface DataQualityCenterProps {
  fields: FieldSpec[];
  data: QualityRecord[];
  onEdit: (recordId: string) => void;
}

export const DataQualityCenter: React.FC<DataQualityCenterProps> = ({
  fields,
  data,
  onEdit,
}) => {
  const report = useMemo(() => checkDataQuality(fields, data), [fields, data]);
  const scoreClass =
    report.score >= 90
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : report.score >= 70
        ? "text-amber-700 bg-amber-50 border-amber-200"
        : "text-rose-700 bg-rose-50 border-rose-200";

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
        <ShieldCheck className="mx-auto h-8 w-8 text-slate-400" />
        <h3 className="mt-3 text-sm font-semibold text-slate-800">
          Chưa có dữ liệu để kiểm tra
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Hãy thêm bản ghi hoặc sinh dữ liệu mẫu trước.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-slate-500" />
            Chất lượng dữ liệu
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Kiểm tra trực tiếp từ metadata và các bản ghi đang hiển thị.
          </p>
        </div>
        <div className={`rounded-lg border px-3 py-2 text-right ${scoreClass}`}>
          <p className="text-2xl font-semibold tracking-tight">{report.score}%</p>
          <p className="text-[11px] font-medium">Điểm hoàn thiện</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Tổng bản ghi</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{report.totalRecords}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Cảnh báo</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{report.issues.length}</p>
        </div>
        <div className="col-span-2 rounded-lg bg-slate-50 p-3 sm:col-span-1">
          <p className="text-xs text-slate-500">Bản ghi trùng</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{report.duplicateRecordIds.length}</p>
        </div>
      </div>

      {report.issues.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Dữ liệu hiện tại không có cảnh báo cần xử lý.
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Danh sách cần xem lại
          </p>
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {report.issues.map((issue, index) => (
              <button
                key={`${issue.recordId}-${issue.fieldName || issue.kind}-${index}`}
                type="button"
                onClick={() => onEdit(issue.recordId)}
                className="flex w-full items-start gap-3 rounded-lg border border-slate-200/80 bg-white p-3 text-left transition hover:border-slate-300 hover:bg-slate-50"
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    issue.severity === "error" ? "text-rose-500" : "text-amber-500"
                  }`}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-slate-800">
                    {issue.fieldLabel || "Bản ghi"}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                    {issue.message}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[10px] text-slate-400">
                  {issue.recordId.slice(0, 8)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
