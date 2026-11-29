"use client";

import React, { useMemo } from "react";
import { BarChart3, Database, PieChart as PieChartIcon } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FieldSpec, LocaleConfig } from "@/lib/schemas/appSpecSchema";
import { TableRecord } from "@/components/dynamic/DynamicTable";
import {
  formatCurrency,
  formatNumber,
} from "@/lib/utils/formatLocale";

interface DynamicDashboardProps {
  fields: FieldSpec[];
  data: TableRecord[];
  locale?: LocaleConfig;
}

interface NumericMetric {
  field: FieldSpec;
  total: number;
  average: number;
}

interface SelectSlice {
  name: string;
  value: number;
}

const CHART_COLORS = ["#475569", "#64748b", "#94a3b8", "#cbd5e1", "#334155"];

const isNumericField = (field: FieldSpec) =>
  field.dataType === "number" || field.component === "NumberInput" ||
  field.dataType === "currency" || field.component === "CurrencyInput";

// Trường liên kết lưu id bản ghi nên không dùng làm nhóm biểu đồ.
const isSelectField = (field: FieldSpec) => field.component === "Select" && !field.relation;

const toNumber = (value: unknown) => {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
};

export const DynamicDashboard: React.FC<DynamicDashboardProps> = ({
  fields,
  data,
  locale,
}) => {
  const numericMetrics = useMemo<NumericMetric[]>(() => {
    return fields
      .filter(isNumericField)
      .map((field) => {
        const values = data
          .map((record) => toNumber(record[field.fieldName]))
          .filter((value): value is number => value !== null);
        const total = values.reduce((sum, value) => sum + value, 0);

        return {
          field,
          total,
          average: values.length ? total / values.length : 0,
        };
      });
  }, [data, fields]);

  const firstNumericField = numericMetrics[0]?.field;
  const firstSelectField = fields.find(isSelectField);

  const numericChartData = useMemo(() => {
    if (!firstNumericField) return [];

    return data.map((record, index) => ({
      name: `#${index + 1}`,
      value: toNumber(record[firstNumericField.fieldName]) ?? 0,
    }));
  }, [data, firstNumericField]);

  const selectChartData = useMemo<SelectSlice[]>(() => {
    if (!firstSelectField) return [];

    const labelByValue = new Map(
      (firstSelectField.options ?? []).map((option) => [option.value, option.label])
    );
    const counts = new Map<string, number>();

    for (const record of data) {
      const rawValue = record[firstSelectField.fieldName];
      const value = String(rawValue ?? "Chưa chọn").trim() || "Chưa chọn";
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }

    return Array.from(counts, ([value, count]) => ({
      name: labelByValue.get(value) ?? value,
      value: count,
    }));
  }, [data, firstSelectField]);

  const hasData = data.length > 0;
  const hasChartData = numericChartData.length > 0 || selectChartData.length > 0;
  const formatMetric = (metric: NumericMetric, value: number) =>
    metric.field.component === "CurrencyInput" || metric.field.dataType === "currency"
      ? formatCurrency(value, locale)
      : formatNumber(value, locale);

  const metricCards = [
    {
      label: "Tổng bản ghi",
      value: formatNumber(data.length, locale),
      icon: Database,
    },
    ...(numericMetrics[0]
      ? [
          {
            label: `Tổng ${numericMetrics[0].field.label}`,
            value: formatMetric(numericMetrics[0], numericMetrics[0].total),
            icon: BarChart3,
          },
          {
            label: `Trung bình ${numericMetrics[0].field.label}`,
            value: formatMetric(numericMetrics[0], numericMetrics[0].average),
            icon: BarChart3,
          },
        ]
      : []),
    ...(numericMetrics[1]
      ? [
          {
            label: `Tổng ${numericMetrics[1].field.label}`,
            value: formatMetric(numericMetrics[1], numericMetrics[1].total),
            icon: BarChart3,
          },
        ]
      : []),
  ].slice(0, 4);

  if (!hasData) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
        <Database className="mx-auto h-8 w-8 text-slate-400" />
        <h3 className="mt-3 text-sm font-semibold text-slate-800">Chưa có dữ liệu để thống kê</h3>
        <p className="mt-1 text-xs text-slate-500">Hãy thêm bản ghi hoặc sinh dữ liệu mẫu trước.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <Icon className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      {hasChartData ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {firstNumericField && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-slate-500" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Phân bổ {firstNumericField.label}</h3>
                  <p className="text-xs text-slate-500">Theo thứ tự các bản ghi hiện tại</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={numericChartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" name={firstNumericField.label} fill="#475569" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {firstSelectField && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <PieChartIcon className="h-4 w-4 text-slate-500" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Phân bố {firstSelectField.label}</h3>
                  <p className="text-xs text-slate-500">Theo các lựa chọn trong dữ liệu</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={selectChartData} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={82} label>
                      {selectChartData.map((slice, index) => (
                        <Cell key={slice.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={30} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-slate-700">Chưa có trường số hoặc Select để vẽ biểu đồ.</p>
          <p className="mt-1 text-xs text-slate-500">Bạn vẫn có thể theo dõi tổng số bản ghi ở các thẻ KPI phía trên.</p>
        </div>
      )}
    </div>
  );
};
