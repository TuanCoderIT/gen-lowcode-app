"use client";

import React from "react";
import {
  Activity,
  Sparkles,
  Users,
  HardDrive,
  Zap,
  ShieldCheck,
  Check,
  CheckCircle2,
  BarChart3,
  Clock,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import type { PlatformUsageStats } from "@/server/actions/adminActions";

interface UsageMonitoringTabProps {
  stats: PlatformUsageStats;
}

export const UsageMonitoringTab: React.FC<UsageMonitoringTabProps> = ({ stats }) => {
  const chartData = [
    {
      name: "Tạo bản ghi",
      count: stats.actionBreakdown.createRecord,
      fill: "#10b981",
    },
    {
      name: "Cập nhật",
      count: stats.actionBreakdown.updateRecord,
      fill: "#3b82f6",
    },
    {
      name: "Xóa bản ghi",
      count: stats.actionBreakdown.deleteRecord,
      fill: "#f43f5e",
    },
    {
      name: "Sửa Schema AI",
      count: stats.actionBreakdown.refineSchema,
      fill: "#8b5cf6",
    },
    {
      name: "Nhập Excel/CSV",
      count: stats.actionBreakdown.bulkImport,
      fill: "#f59e0b",
    },
  ];

  const totalAuditEvents =
    stats.actionBreakdown.createRecord +
    stats.actionBreakdown.updateRecord +
    stats.actionBreakdown.deleteRecord +
    stats.actionBreakdown.refineSchema +
    stats.actionBreakdown.bulkImport +
    stats.actionBreakdown.other;

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-300">
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-200/80 bg-gradient-to-r from-purple-50 via-white to-blue-50 p-6 shadow-xs dark:border-purple-900/50 dark:from-purple-950/30 dark:via-slate-900 dark:to-blue-950/30 sm:p-8">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white/80 px-3 py-1 text-xs font-semibold text-purple-700 shadow-2xs dark:border-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
            <Zap className="h-3.5 w-3.5" />
            Giám sát Tài nguyên & Mô hình Hạn mức (LLM & Resource Observability)
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Giám sát Sử dụng AI & Cơ sở Dữ liệu
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Theo dõi lưu lượng gọi Google Gemini Flash, dung lượng lưu trữ JSONB, phân tích tần suất thao tác dữ liệu và cấu hình hạn mức người dùng.
          </p>
        </div>
      </div>

      {/* 2. 4 Thẻ KPI Tài nguyên */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Lượt gọi AI */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Lượt gọi Gemini AI
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.aiUsage.totalEstimatedCalls.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
              lượt gọi
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Ước tính ~{(stats.aiUsage.estimatedTokensConsumed / 1000).toFixed(0)}k tokens tiêu thụ
          </p>
        </div>

        {/* Dung lượng lưu trữ JSONB */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Dung lượng JSONB
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <HardDrive className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.storageUsage.estimatedDataSizeKb > 1024
                ? `${(stats.storageUsage.estimatedDataSizeKb / 1024).toFixed(1)} MB`
                : `${stats.storageUsage.estimatedDataSizeKb} KB`}
            </span>
            <span className="text-xs text-slate-500">ước tính</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {stats.storageUsage.businessRecords} nghiệp vụ • {stats.storageUsage.auditRecords} audit
          </p>
        </div>

        {/* Tần suất Audit Events */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Sự kiện Audit Log
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {totalAuditEvents.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs text-slate-500">thao tác ghi</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Lưu vào entity `__system_audit`
          </p>
        </div>

        {/* Độ trễ phản hồi AI */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Độ trễ trung bình AI
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              ~2.4s
            </span>
            <span className="text-xs font-medium text-emerald-600">rất nhanh</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Model: {stats.aiUsage.model}
          </p>
        </div>
      </div>

      {/* 3. Phân tích Chi tiết Hoạt động & Top Người dùng */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Biểu đồ phân bổ thao tác */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                Phân bổ Thao tác Dữ liệu (Audit Trail Breakdown)
              </h3>
              <p className="text-xs text-slate-500">
                Tần suất các hành động tạo, sửa, xóa, nạp file và refine schema
              </p>
            </div>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  formatter={(value: unknown) => [`${value} lần`, "Số lượng"]}
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    border: "none",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={45}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Active Users */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                Top Người dùng Tích cực nhất (Active Creators)
              </h3>
              <p className="text-xs text-slate-500">
                Các tài khoản sở hữu số lượng ứng dụng cao nhất hệ thống
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
                  <th className="pb-3 font-semibold">Người dùng</th>
                  <th className="pb-3 font-semibold">Vai trò</th>
                  <th className="pb-3 text-right font-semibold">Số App sở hữu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {stats.topActiveUsers.map((u, idx) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-medium text-slate-900 dark:text-slate-100">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          #{idx + 1}
                        </span>
                        <div>
                          <span>{u.name}</span>
                          <span className="block text-[10px] font-mono text-slate-400">
                            {u.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          u.platformRole === "SUPER_ADMIN"
                            ? "bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300"
                            : "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                        }`}
                      >
                        {u.platformRole}
                      </span>
                    </td>
                    <td className="py-3 text-right font-bold text-purple-600 dark:text-purple-400">
                      {u.ownedAppsCount} apps
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 4. Mô hình Hạn mức & Khả năng Thương mại hóa (Quotas & Pricing Simulation) */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              Chính sách Định mức & Khả năng Thương mại hóa (Platform Quotas)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mô hình phân cấp gói tài nguyên phục vụ thuyết trình tính khả thi kinh doanh của Đồ án Tốt nghiệp
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Hệ thống Quota: Đang kích hoạt
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {stats.quotaTiers.map((tier) => (
            <div
              key={tier.tierName}
              className={`rounded-2xl p-6 border transition relative ${
                tier.isCurrentDefault
                  ? "border-purple-300 bg-purple-50/30 dark:border-purple-800 dark:bg-purple-950/20 shadow-xs ring-1 ring-purple-200 dark:ring-purple-900"
                  : "border-slate-200/80 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  {tier.badge}
                </span>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {tier.price}
                </span>
              </div>

              <h4 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
                {tier.tierName}
              </h4>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {tier.targetAudience}
              </p>

              <div className="mt-6 space-y-3 border-t border-slate-200/60 dark:border-slate-700/60 pt-4 text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{tier.appsLimit}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{tier.recordsLimit}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{tier.aiLimit}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

