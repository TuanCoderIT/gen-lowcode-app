import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/server/security/auth";
import { AdminNav } from "./AdminNav";
import { UserProfileMenu } from "@/components/dynamic/UserProfileMenu";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Super Admin Portal | GenLCDP Control Plane",
  description: "Bảng điều khiển quản trị toàn diện nền tảng GenLCDP",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // 1. Kiểm tra session đăng nhập
  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }

  // 2. Kiểm tra vai trò SUPER_ADMIN ở server-side
  const platformRole = (session.user as { platformRole?: string })?.platformRole;
  if (platformRole !== "SUPER_ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 dark:bg-slate-950 font-sans">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/50 rounded-2xl p-6 shadow-sm text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-600 dark:text-red-400 mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Truy cập bị từ chối (403)
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Khu vực này chỉ dành riêng cho <strong>Quản trị viên Hệ thống (SUPER_ADMIN)</strong>. Tài khoản của bạn không có quyền truy cập.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại Trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600 text-white shadow-sm">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tracking-tight">GenLCDP Control Plane</span>
                  <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-purple-700 dark:bg-purple-950/80 dark:text-purple-300">
                    Super Admin
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Hệ thống giám sát & quản trị nền tảng
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Về Trang chủ Citizen Dev</span>
              <span className="sm:hidden">Trang chủ</span>
            </Link>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
            <UserProfileMenu user={session.user} />
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 border-t border-slate-100 dark:border-slate-900">
          <AdminNav />
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

