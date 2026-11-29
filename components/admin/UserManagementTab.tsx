"use client";

import React, { useState, useTransition } from "react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  ShieldCheck,
  User as UserIcon,
  Trash2,
  ArrowUpDown,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdminUserItem } from "@/server/actions/adminActions";
import {
  updateUserPlatformRoleAction,
  deleteUserAsAdminAction,
} from "@/server/actions/adminActions";

interface UserManagementTabProps {
  initialUsers: AdminUserItem[];
  currentUserId?: string;
}

export const UserManagementTab: React.FC<UserManagementTabProps> = ({
  initialUsers,
  currentUserId,
}) => {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "SUPER_ADMIN" | "USER">("ALL");

  // Modal states
  const [roleTargetUser, setRoleTargetUser] = useState<AdminUserItem | null>(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState<AdminUserItem | null>(null);

  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  // Lọc dữ liệu client-side mượt mà
  const filteredUsers = users.filter((u) => {
    const matchesRole =
      roleFilter === "ALL" || u.platformRole === roleFilter;
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      (u.name && u.name.toLowerCase().includes(query)) ||
      u.email.toLowerCase().includes(query);

    return matchesRole && matchesSearch;
  });

  const superAdminCount = users.filter((u) => u.platformRole === "SUPER_ADMIN").length;
  const citizenDevCount = users.filter((u) => u.platformRole === "USER").length;

  const handleUpdateRole = () => {
    if (!roleTargetUser) return;
    const nextRole = roleTargetUser.platformRole === "SUPER_ADMIN" ? "USER" : "SUPER_ADMIN";

    setFeedback(null);
    startTransition(async () => {
      const res = await updateUserPlatformRoleAction(roleTargetUser.id, nextRole);
      if (res.success) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === roleTargetUser.id ? { ...u, platformRole: nextRole } : u
          )
        );
        setFeedback({
          type: "success",
          message: `Đã đổi vai trò của ${roleTargetUser.email} thành ${
            nextRole === "SUPER_ADMIN" ? "Super Admin" : "Citizen Dev"
          }.`,
        });
        setRoleTargetUser(null);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Không thể cập nhật vai trò người dùng.",
        });
      }
    });
  };

  const handleDeleteUser = () => {
    if (!deleteTargetUser) return;

    setFeedback(null);
    startTransition(async () => {
      const res = await deleteUserAsAdminAction(deleteTargetUser.id);
      if (res.success) {
        setUsers((prev) => prev.filter((u) => u.id !== deleteTargetUser.id));
        setFeedback({
          type: "success",
          message: `Đã xóa tài khoản ${deleteTargetUser.email} thành công.`,
        });
        setDeleteTargetUser(null);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Không thể xóa người dùng.",
        });
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      {/* 1. Header & Bộ đếm */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <Users className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            Quản trị Người dùng Hệ thống
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tổng cộng <strong>{users.length}</strong> tài khoản đăng ký trên toàn bộ sàn GenLCDP
          </p>
        </div>

        {/* Nút lọc nhanh theo vai trò */}
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white p-1 text-xs dark:border-slate-800 dark:bg-slate-900 shadow-2xs">
          <button
            type="button"
            onClick={() => setRoleFilter("ALL")}
            className={`rounded-md px-3 py-1.5 font-semibold transition ${
              roleFilter === "ALL"
                ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Tất cả ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter("SUPER_ADMIN")}
            className={`rounded-md px-3 py-1.5 font-semibold transition flex items-center gap-1.5 ${
              roleFilter === "SUPER_ADMIN"
                ? "bg-purple-600 text-white shadow-2xs"
                : "text-purple-600 hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-950/40"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Super Admin ({superAdminCount})
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter("USER")}
            className={`rounded-md px-3 py-1.5 font-semibold transition flex items-center gap-1.5 ${
              roleFilter === "USER"
                ? "bg-blue-600 text-white shadow-2xs"
                : "text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
            }`}
          >
            <UserIcon className="h-3.5 w-3.5" />
            Citizen Dev ({citizenDevCount})
          </button>
        </div>
      </div>

      {/* Thông báo phản hồi */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl p-3.5 text-xs font-medium ${
            feedback.type === "success"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 text-[11px]"
          >
            Đóng
          </button>
        </div>
      )}

      {/* 2. Thanh tìm kiếm */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm kiếm người dùng theo họ tên, email..."
          className="pl-10 h-10 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl"
        />
      </div>

      {/* 3. Bảng danh sách người dùng */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="py-3.5 px-4 font-semibold">Người dùng</th>
                <th className="py-3.5 px-4 font-semibold">Vai trò Nền tảng</th>
                <th className="py-3.5 px-4 font-semibold">Ứng dụng Sở hữu & Tham gia</th>
                <th className="py-3.5 px-4 font-semibold">Ngày tham gia</th>
                <th className="py-3.5 px-4 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredUsers.length > 0 ? (
                filteredUsers.map((u) => {
                  const isCurrent = u.id === currentUserId;
                  const isSuper = u.platformRole === "SUPER_ADMIN";
                  const initials = u.name
                    ? u.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .substring(0, 2)
                        .toUpperCase()
                    : u.email.substring(0, 2).toUpperCase();

                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition ${
                        isCurrent ? "bg-purple-50/20 dark:bg-purple-950/10" : ""
                      }`}
                    >
                      {/* Người dùng */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white font-bold text-xs ring-2 ring-slate-100 dark:ring-slate-800 overflow-hidden shrink-0">
                            {u.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={u.image}
                                alt={u.name || "Avatar"}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              initials
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {u.name || "Chưa đặt tên"}
                              </span>
                              {isCurrent && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <span className="block text-[11px] text-slate-500 font-mono">
                              {u.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Vai trò */}
                      <td className="py-3.5 px-4">
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Super Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">
                            <UserIcon className="h-3.5 w-3.5" />
                            Citizen Developer
                          </span>
                        )}
                      </td>

                      {/* Ứng dụng */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                            <span className="font-semibold">{u.ownedAppsCount}</span> sở hữu
                            <span className="text-slate-300 dark:text-slate-700">•</span>
                            <span className="font-semibold">{u.membershipsCount}</span> thành viên
                          </div>
                          {u.ownedAppsPreview.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {u.ownedAppsPreview.map((app) => (
                                <span
                                  key={app.appId}
                                  className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400 truncate max-w-[120px]"
                                  title={app.appName}
                                >
                                  {app.appName}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Ngày tham gia */}
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {format(new Date(u.createdAt), "dd/MM/yyyy HH:mm")}
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Nút Đổi Vai Trò */}
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isCurrent || isPending}
                            onClick={() => setRoleTargetUser(u)}
                            title={
                              isCurrent
                                ? "Không thể tự đổi vai trò của bạn"
                                : isSuper
                                ? "Hạ cấp xuống Citizen Dev"
                                : "Thăng cấp lên Super Admin"
                            }
                            className={`h-8 px-2.5 text-xs font-semibold ${
                              isSuper
                                ? "text-purple-700 hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-950/50"
                                : "text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/50"
                            }`}
                          >
                            <ArrowUpDown className="h-3.5 w-3.5 mr-1" />
                            {isSuper ? "Hạ cấp" : "Thăng cấp"}
                          </Button>

                          {/* Nút Xóa */}
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isCurrent || isPending}
                            onClick={() => setDeleteTargetUser(u)}
                            title={
                              isCurrent
                                ? "Không thể tự xóa chính mình"
                                : "Xóa tài khoản khỏi hệ thống"
                            }
                            className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    Không tìm thấy người dùng phù hợp với tiêu chí tìm kiếm.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Modal Xác nhận Thay đổi Vai trò */}
      {roleTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in-0">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950/80 dark:text-purple-400">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Xác nhận Thay đổi Quyền Hạn
                </h3>
                <p className="text-xs text-slate-500">
                  Phân quyền vận hành nền tảng GenLCDP
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
              <p>
                Bạn có chắc chắn muốn chuyển đổi vai trò của tài khoản:
              </p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                {roleTargetUser.name ? `${roleTargetUser.name} (${roleTargetUser.email})` : roleTargetUser.email}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="font-semibold">Từ:</span>
                <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-bold dark:bg-slate-700">
                  {roleTargetUser.platformRole}
                </span>
                <span>→</span>
                <span className="font-semibold">Thành:</span>
                <span className="rounded bg-purple-600 px-2 py-0.5 text-[11px] font-bold text-white">
                  {roleTargetUser.platformRole === "SUPER_ADMIN" ? "USER (Citizen Dev)" : "SUPER_ADMIN"}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setRoleTargetUser(null)}
              >
                Hủy
              </Button>
              <Button
                size="sm"
                disabled={isPending}
                onClick={handleUpdateRole}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold"
              >
                {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Xác nhận Thay đổi
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal Xác nhận Xóa Người Dùng */}
      {deleteTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in-0">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xl dark:border-rose-900/50 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-rose-950 dark:text-rose-200">
                  Xác nhận Xóa Tài Khoản
                </h3>
                <p className="text-xs text-rose-600/80 dark:text-rose-400">
                  Hành động này không thể hoàn tác
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-600 dark:text-slate-300">
              Bạn đang chuẩn bị xóa người dùng{" "}
              <strong>{deleteTargetUser.name || deleteTargetUser.email}</strong> (
              <span className="font-mono text-slate-700 dark:text-slate-200">
                {deleteTargetUser.email}
              </span>
              ).
            </p>

            <div className="mt-3 rounded-lg bg-rose-50 p-3 text-[11px] text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
              ⚠️ Các ứng dụng do người dùng này tạo ra sẽ được giữ lại an toàn, nhưng quyền chủ sở hữu sẽ chuyển về vô chủ (null). Quyền thành viên trong các app khác sẽ bị hủy.
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setDeleteTargetUser(null)}
              >
                Hủy bỏ
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={isPending}
                onClick={handleDeleteUser}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Xóa Vĩnh Viễn
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

