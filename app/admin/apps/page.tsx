import React from "react";
import { getAllAppsAdminAction } from "@/server/actions/adminActions";
import { AppCatalogTab } from "@/components/admin/AppCatalogTab";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Danh mục Ứng dụng Toàn sàn | GenLCDP Super Admin",
  description: "Quản lý và tra cứu toàn bộ ứng dụng trên nền tảng GenLCDP",
};

export default async function AdminAppsPage() {
  const result = await getAllAppsAdminAction();

  if (!result.success || !result.apps) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
        <div className="flex items-center gap-2 font-bold text-base">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          Không thể tải danh sách ứng dụng
        </div>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">
          {result.error || "Đã xảy ra lỗi khi truy vấn cơ sở dữ liệu."}
        </p>
      </div>
    );
  }

  return <AppCatalogTab initialApps={result.apps} />;
}

