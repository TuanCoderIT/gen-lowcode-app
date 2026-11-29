import React from "react";
import { getPlatformUsageAction } from "@/server/actions/adminActions";
import { UsageMonitoringTab } from "@/components/admin/UsageMonitoringTab";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Giám sát AI & Hạn mức Quotas | GenLCDP Super Admin",
  description: "Theo dõi lượng tiêu thụ tài nguyên AI và định mức lưu trữ hệ thống",
};

export default async function AdminUsagePage() {
  const result = await getPlatformUsageAction();

  if (!result.success || !result.data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
        <div className="flex items-center gap-2 font-bold text-base">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          Không thể tải dữ liệu giám sát tài nguyên
        </div>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">
          {result.error || "Đã xảy ra lỗi khi tính toán số liệu tiêu thụ."}
        </p>
      </div>
    );
  }

  return <UsageMonitoringTab stats={result.data} />;
}

