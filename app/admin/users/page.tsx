import React from "react";
import { getAllUsersAction } from "@/server/actions/adminActions";
import { UserManagementTab } from "@/components/admin/UserManagementTab";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Quản lý Người dùng | GenLCDP Super Admin",
  description: "Danh sách và phân quyền người dùng toàn hệ sinh thái GenLCDP",
};

export default async function AdminUsersPage() {
  const result = await getAllUsersAction();

  if (!result.success || !result.users) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
        <div className="flex items-center gap-2 font-bold text-base">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          Không thể tải danh sách người dùng
        </div>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">
          {result.error || "Đã xảy ra lỗi khi truy vấn cơ sở dữ liệu."}
        </p>
      </div>
    );
  }

  return (
    <UserManagementTab
      initialUsers={result.users}
      currentUserId={result.currentUserId}
    />
  );
}

