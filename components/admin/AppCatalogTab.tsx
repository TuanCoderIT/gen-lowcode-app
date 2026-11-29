"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import {
  Layers,
  Search,
  ExternalLink,
  Code2,
  Trash2,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Database,
  FileCode,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdminAppItem } from "@/server/actions/adminActions";
import { deleteAppAsAdminAction } from "@/server/actions/adminActions";

interface AppCatalogTabProps {
  initialApps: AdminAppItem[];
}

const THEME_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  blue: {
    bg: "bg-blue-50 dark:bg-blue-950/70",
    text: "text-blue-700 dark:text-blue-300",
    border: "border-blue-200/60 dark:border-blue-800/60",
  },
  emerald: {
    bg: "bg-emerald-50 dark:bg-emerald-950/70",
    text: "text-emerald-700 dark:text-emerald-300",
    border: "border-emerald-200/60 dark:border-emerald-800/60",
  },
  violet: {
    bg: "bg-purple-50 dark:bg-purple-950/70",
    text: "text-purple-700 dark:text-purple-300",
    border: "border-purple-200/60 dark:border-purple-800/60",
  },
  amber: {
    bg: "bg-amber-50 dark:bg-amber-950/70",
    text: "text-amber-700 dark:text-amber-300",
    border: "border-amber-200/60 dark:border-amber-800/60",
  },
  rose: {
    bg: "bg-rose-50 dark:bg-rose-950/70",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-200/60 dark:border-rose-800/60",
  },
};

export const AppCatalogTab: React.FC<AppCatalogTabProps> = ({ initialApps }) => {
  const router = useRouter();
  const [apps, setApps] = useState<AdminAppItem[]>(initialApps);
  const [search, setSearch] = useState("");
  const [themeFilter, setThemeFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "RECORDS" | "FIELDS">("NEWEST");

  // Modal states
  const [inspectingApp, setInspectingApp] = useState<AdminAppItem | null>(null);
  const [deleteTargetApp, setDeleteTargetApp] = useState<AdminAppItem | null>(null);
  const [hasCopiedJson, setHasCopiedJson] = useState(false);

  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  // Lọc và sắp xếp
  const filteredApps = apps
    .filter((app) => {
      const matchesTheme = themeFilter === "ALL" || app.theme === themeFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        app.appName.toLowerCase().includes(q) ||
        app.appId.toLowerCase().includes(q) ||
        app.ownerName.toLowerCase().includes(q) ||
        app.ownerEmail.toLowerCase().includes(q);

      return matchesTheme && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "RECORDS") return b.recordCount - a.recordCount;
      if (sortBy === "FIELDS") return b.totalFieldsCount - a.totalFieldsCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const totalRecordsAcrossApps = apps.reduce((sum, a) => sum + a.recordCount, 0);

  const handleCopySpec = () => {
    if (!inspectingApp?.spec) return;
    navigator.clipboard.writeText(JSON.stringify(inspectingApp.spec, null, 2));
    setHasCopiedJson(true);
    setTimeout(() => setHasCopiedJson(false), 2000);
  };

  const handleDeleteApp = () => {
    if (!deleteTargetApp) return;

    setFeedback(null);
    startTransition(async () => {
      const res = await deleteAppAsAdminAction(deleteTargetApp.appId);
      if (res.success) {
        setApps((prev) => prev.filter((a) => a.appId !== deleteTargetApp.appId));
        setFeedback({
          type: "success",
          message: `Đã xóa hoàn toàn ứng dụng "${deleteTargetApp.appName}" (${deleteTargetApp.appId}) và toàn bộ bản ghi liên quan.`,
        });
        setDeleteTargetApp(null);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Không thể xóa ứng dụng.",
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
            <Layers className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            Danh mục Ứng dụng Toàn sàn
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tổng cộng <strong>{apps.length}</strong> ứng dụng và{" "}
            <strong>{totalRecordsAcrossApps.toLocaleString("vi-VN")}</strong> bản ghi dữ liệu JSONB
          </p>
        </div>

        {/* Thao tác Lọc Theme & Sắp xếp */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Lọc theo Theme */}
          <select
            value={themeFilter}
            onChange={(e) => setThemeFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200/80 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="ALL">Tất cả Theme ({apps.length})</option>
            <option value="blue">Blue (Xanh dương)</option>
            <option value="emerald">Emerald (Xanh ngọc)</option>
            <option value="violet">Violet (Tím)</option>
            <option value="amber">Amber (Hổ phách)</option>
            <option value="rose">Rose (Đỏ hồng)</option>
          </select>

          {/* Sắp xếp */}
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "NEWEST" | "RECORDS" | "FIELDS")
            }
            className="h-9 rounded-lg border border-slate-200/80 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="NEWEST">Sắp xếp: Mới nhất</option>
            <option value="RECORDS">Sắp xếp: Nhiều bản ghi nhất</option>
            <option value="FIELDS">Sắp xếp: Quy mô lớn (Nhiều trường)</option>
          </select>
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
          placeholder="Tìm kiếm ứng dụng theo tên app, mã appId, chủ sở hữu..."
          className="pl-10 h-10 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl"
        />
      </div>

      {/* 3. Bảng danh sách ứng dụng */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="py-3.5 px-4 font-semibold">Tên Ứng dụng & Mã App</th>
                <th className="py-3.5 px-4 font-semibold">Theme</th>
                <th className="py-3.5 px-4 font-semibold">Chủ sở hữu (Owner)</th>
                <th className="py-3.5 px-4 font-semibold">Cấu trúc Schema</th>
                <th className="py-3.5 px-4 font-semibold">Dữ liệu & Thành viên</th>
                <th className="py-3.5 px-4 font-semibold">Ngày tạo</th>
                <th className="py-3.5 px-4 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredApps.length > 0 ? (
                filteredApps.map((app) => {
                  const themeStyle = THEME_STYLES[app.theme] || THEME_STYLES.blue;

                  return (
                    <tr
                      key={app.appId}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                    >
                      {/* Tên & AppId */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {app.appName}
                          </span>
                          <span className="block text-[11px] font-mono text-slate-400">
                            {app.appId}
                          </span>
                          {app.description && (
                            <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1 max-w-xs">
                              {app.description}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Theme */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border capitalize ${themeStyle.bg} ${themeStyle.text} ${themeStyle.border}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {app.theme}
                        </span>
                      </td>

                      {/* Chủ sở hữu */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {app.ownerName}
                          </span>
                          {app.ownerEmail !== "N/A" && (
                            <span className="block text-[10px] text-slate-400 font-mono">
                              {app.ownerEmail}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Cấu trúc Schema */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <span className="font-semibold">{app.entityCount}</span> entities
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          <span className="font-semibold">{app.totalFieldsCount}</span> fields
                        </div>
                      </td>

                      {/* Dữ liệu & Thành viên */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 text-slate-900 dark:text-slate-100 font-semibold">
                            <Database className="h-3.5 w-3.5 text-emerald-600" />
                            <span>{app.recordCount.toLocaleString("vi-VN")} bản ghi</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {app.memberCount} thành viên
                          </div>
                        </div>
                      </td>

                      {/* Ngày tạo */}
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {format(new Date(app.createdAt), "dd/MM/yyyy HH:mm")}
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Nút Xem Spec JSON */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setInspectingApp(app)}
                            title="Xem cấu hình Spec JSON"
                            className="h-8 px-2 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
                          >
                            <Code2 className="h-3.5 w-3.5 mr-1 text-purple-600" />
                            Spec
                          </Button>

                          {/* Nút Mở Ứng dụng */}
                          <Link href={`/app/${app.appId}`} target="_blank">
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Mở ứng dụng trên tab mới"
                              className="h-8 px-2 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                            >
                              <ExternalLink className="h-3.5 w-3.5 mr-1" />
                              Mở
                            </Button>
                          </Link>

                          {/* Nút Xóa App */}
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isPending}
                            onClick={() => setDeleteTargetApp(app)}
                            title="Xóa ứng dụng và dữ liệu liên quan"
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
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    Không tìm thấy ứng dụng nào phù hợp với điều kiện tìm kiếm.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Modal Spec Inspector */}
      {inspectingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0">
          <div className="flex h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-950/70 dark:text-purple-400">
                  <FileCode className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    AppSpec Inspector: {inspectingApp.appName}
                  </h3>
                  <p className="text-xs font-mono text-slate-400">
                    {inspectingApp.appId} • Theme: {inspectingApp.theme}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopySpec}
                  className="h-8 text-xs font-medium"
                >
                  {hasCopiedJson ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                      Đã sao chép!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Sao chép JSON
                    </>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setInspectingApp(null)}
                  className="h-8 text-xs"
                >
                  Đóng
                </Button>
              </div>
            </div>

            {/* Body Modal - Code View */}
            <div className="flex-1 overflow-auto bg-slate-950 p-4 font-mono text-xs text-slate-200 rounded-b-2xl">
              <pre className="whitespace-pre-wrap leading-5">
                {JSON.stringify(inspectingApp.spec, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal Xác nhận Xóa Ứng dụng */}
      {deleteTargetApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xl dark:border-rose-900/50 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-rose-950 dark:text-rose-200">
                  Xác nhận Xóa Ứng Dụng
                </h3>
                <p className="text-xs text-rose-600/80 dark:text-rose-400">
                  Hành động này sẽ xóa vĩnh viễn dữ liệu
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-600 dark:text-slate-300">
              Bạn đang chuẩn bị xóa ứng dụng{" "}
              <strong>&ldquo;{deleteTargetApp.appName}&rdquo;</strong> (
              <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold">
                {deleteTargetApp.appId}
              </span>
              ).
            </p>

            <div className="mt-3 rounded-lg bg-rose-50 p-3.5 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 space-y-1">
              <p className="font-semibold">⚠️ Cảnh báo tác động dữ liệu:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-rose-700 dark:text-rose-400">
                <li>Bản thiết kế schema (`AppDefinition`) sẽ bị xóa.</li>
                <li>
                  Toàn bộ <strong>{deleteTargetApp.recordCount}</strong> bản ghi dữ liệu trong `app_data_records` sẽ bị xóa sạch tự động (Cascade).
                </li>
                <li>Tất cả phân quyền thành viên trong `app_members` sẽ bị thu hồi.</li>
              </ul>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setDeleteTargetApp(null)}
              >
                Hủy bỏ
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={isPending}
                onClick={handleDeleteApp}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Xóa Vĩnh Viễn Ứng Dụng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

