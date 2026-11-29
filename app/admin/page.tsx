import React from "react";
import { getPlatformStatsAction } from "@/server/actions/adminActions";
import { SystemOverviewTab } from "@/components/admin/SystemOverviewTab";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const result = await getPlatformStatsAction();

  if (!result.success || !result.data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
        <div className="flex items-center gap-2 font-bold text-base">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          Không thể tải dữ liệu thống kê hệ thống
        </div>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">
          {result.error || "Đã xảy ra lỗi không xác định khi truy vấn số liệu nền tảng."}
        </p>
      </div>
    );
  }

  return <SystemOverviewTab stats={result.data} />;
}
