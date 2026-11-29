"use client";

import React from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Users,
  Layers,
  Database,
  Activity,
  ArrowRight,
  TrendingUp,
  Server,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Palette,
  BarChart3,
} from "lucide-react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";
import type { PlatformStats } from "@/server/actions/adminActions";

interface SystemOverviewTabProps {
  stats: PlatformStats;
}

export const SystemOverviewTab: React.FC<SystemOverviewTabProps> = ({ stats }) => {
  return (
    <div className="space-y-8 animate-in fade-in-50 duration-300">
      {/* 1. Header Banner Chào mừng */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-200/80 bg-gradient-to-r from-purple-50 via-white to-blue-50 p-6 shadow-xs dark:border-purple-900/50 dark:from-purple-950/30 dark:via-slate-900 dark:to-blue-950/30 sm:p-8">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white/80 px-3 py-1 text-xs font-semibold text-purple-700 shadow-2xs dark:border-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Bảng điều khiển Giám sát Vận hành (Platform Control Plane)
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Tổng quan Hệ sinh thái GenLCDP
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Theo dõi thời gian thực số lượng người dùng, ứng dụng, dữ liệu JSONB và tình trạng kết nối các dịch vụ cốt lõi.
          </p>
        </div>
      </div>

      {/* 2. 4 Thẻ KPI chính */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI: Người dùng */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Người dùng
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.totalUsers.toLocaleString("vi-VN")}
            </span>
            {stats.newUsersLast7Days > 0 && (
              <span className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="mr-0.5 h-3 w-3" />+{stats.newUsersLast7Days} 7 ngày
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {stats.superAdminCount} Super Admin • {stats.citizenDevCount} Citizen Dev
          </p>
        </div>

        {/* KPI: Ứng dụng */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tổng Ứng dụng
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.totalApps.toLocaleString("vi-VN")}
            </span>
            {stats.newAppsLast7Days > 0 && (
              <span className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="mr-0.5 h-3 w-3" />+{stats.newAppsLast7Days} 7 ngày
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Được lưu trong bảng `app_definitions`
          </p>
        </div>

        {/* KPI: Bản ghi JSONB */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Dữ liệu JSONB
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Database className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.totalRecords.toLocaleString("vi-VN")}
            </span>
            {stats.newRecordsLast7Days > 0 && (
              <span className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="mr-0.5 h-3 w-3" />+{stats.newRecordsLast7Days} mới
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Bản ghi trong `app_data_records`
          </p>
        </div>

        {/* KPI: Mật độ dữ liệu trung bình */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mật độ Dữ liệu
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.averageRecordsPerApp.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs font-normal text-slate-500">bản ghi/app</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Mức độ tích cực sử dụng ứng dụng
          </p>
        </div>
      </div>

      {/* 3. Biểu đồ Thống kê (Charts) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Biểu đồ 1: Phân bố Theme */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Palette className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                Phân bố Theme Màu sắc Ứng dụng
              </h3>
              <p className="text-xs text-slate-500">
                Tỷ lệ các bảng màu được AI và người dùng lựa chọn
              </p>
            </div>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.themeDistribution}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={45}
                  paddingAngle={3}
                  label={({ percent }: { percent?: number }) =>
                    (percent ?? 0) > 0 ? `${((percent ?? 0) * 100).toFixed(0)}%` : ""
                  }
                >
                  {stats.themeDistribution.map((entry) => (
                    <Cell key={entry.theme} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${value} ứng dụng`,
                    String(name),
                  ]}
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    border: "none",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  formatter={(value) => (
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Biểu đồ 2: Top Apps theo lượng bản ghi */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                Top Ứng dụng có nhiều Dữ liệu nhất
              </h3>
              <p className="text-xs text-slate-500">
                Các ứng dụng có lượng bản ghi JSONB cao nhất hệ thống
              </p>
            </div>
          </div>

          <div className="mt-4 h-64 w-full">
            {stats.topAppsByRecords.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.topAppsByRecords}
                  margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                  <XAxis
                    dataKey="appName"
                    tick={{ fontSize: 11 }}
                    interval={0}
                    tickFormatter={(val: string) =>
                      val.length > 12 ? `${val.substring(0, 10)}...` : val
                    }
                  />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip
                    formatter={(value: unknown) => [`${value} bản ghi`, "Số lượng"]}
                    labelFormatter={(label: unknown) => `Ứng dụng: ${label}`}
                    contentStyle={{
                      backgroundColor: "rgba(15, 23, 42, 0.9)",
                      border: "none",
                      borderRadius: "8px",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="recordCount"
                    fill="#8b5cf6"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={45}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Chưa có đủ dữ liệu ứng dụng để lập biểu đồ
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Danh sách Ứng dụng mới nhất */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              Ứng dụng Mới khởi tạo Gần đây
            </h3>
            <p className="text-xs text-slate-500">
              5 ứng dụng được tạo mới nhất trên toàn nền tảng
            </p>
          </div>
          <Link
            href="/admin/apps"
            className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 hover:text-purple-700 dark:text-purple-400 transition"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
                <th className="pb-3 font-semibold">Tên Ứng dụng</th>
                <th className="pb-3 font-semibold">Theme</th>
                <th className="pb-3 font-semibold">Chủ sở hữu (Owner)</th>
                <th className="pb-3 font-semibold">Thời gian tạo</th>
                <th className="pb-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {stats.recentApps.map((app) => (
                <tr key={app.appId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 font-medium text-slate-900 dark:text-slate-100">
                    {app.appName}
                    <span className="block text-[10px] text-slate-400 font-mono">
                      {app.appId}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {app.theme}
                    </span>
                  </td>
                  <td className="py-3 text-slate-600 dark:text-slate-400">
                    {app.ownerName}
                  </td>
                  <td className="py-3 text-slate-500">
                    {format(new Date(app.createdAt), "dd/MM/yyyy HH:mm")}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/app/${app.appId}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                    >
                      <span>Mở app</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Giám sát Sức khỏe Dịch vụ (Service Health) */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Server className="h-4 w-4 text-purple-600 dark:text-purple-400" />
          Chỉ số Vận hành & Sức khỏe Dịch vụ Nền tảng
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Giám sát trạng thái hoạt động thực tế của Database, AI Model và Auth Provider
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* PostgreSQL & Prisma */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/60 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/40">
            {stats.systemHealth.database.status === "HEALTHY" ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                PostgreSQL (Prisma ORM)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stats.systemHealth.database.status === "HEALTHY"
                  ? `Kết nối ổn định • Độ trễ: ${stats.systemHealth.database.latencyMs}ms`
                  : stats.systemHealth.database.error || "Mất kết nối"}
              </p>
            </div>
          </div>

          {/* Gemini AI */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/60 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/40">
            {stats.systemHealth.ai.status === "READY" ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Google AI ({stats.systemHealth.ai.model})
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stats.systemHealth.ai.status === "READY"
                  ? "API Key đã cấu hình & sẵn sàng"
                  : "Chưa thiết lập GOOGLE_GENERATIVE_AI_API_KEY"}
              </p>
            </div>
          </div>

          {/* NextAuth & RBAC */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/60 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/40">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Phiên đăng nhập & RBAC
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stats.systemHealth.auth.provider}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

