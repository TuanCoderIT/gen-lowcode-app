"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Layers, LogOut, ShieldCheck, User as UserIcon, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface UserProfileMenuProps {
  user?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    platformRole?: string | null;
  } | null;
  appRoleLabel?: string;
}

export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({ user, appRoleLabel }) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            Đăng nhập
          </Button>
        </Link>
        <Link href="/register">
          <Button
            size="sm"
            className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-xs"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1" />
            Đăng ký
          </Button>
        </Link>
      </div>
    );
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut({ redirect: false });
      router.refresh();
      router.push("/");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isSuperAdmin = user.platformRole === "SUPER_ADMIN";
  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : user.email?.substring(0, 2).toUpperCase() || "U";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-full p-1 pl-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <div className="hidden max-w-32 text-right sm:block xl:max-w-40">
          <p className="text-sm font-semibold leading-tight [overflow-wrap:anywhere] text-slate-900 dark:text-slate-100">
            {user.name || user.email}
          </p>
          <span
            title={appRoleLabel ? `Vai trò trong ứng dụng: ${appRoleLabel}` : undefined}
            className={`mt-0.5 block truncate text-xs font-medium ${
              isSuperAdmin
                ? "text-purple-600 dark:text-purple-400 font-bold"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            {appRoleLabel ?? (isSuperAdmin ? "Super Admin" : "Citizen Dev")}
          </span>
        </div>

        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white text-xs font-bold overflow-hidden shadow-xs ring-1 ring-slate-200 dark:ring-slate-700">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={user.name || "Avatar"}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </div>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900 z-50 animate-in fade-in-0 zoom-in-95">
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold [overflow-wrap:anywhere] text-slate-900 dark:text-slate-100">
                {user.name || "Người dùng"}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
              <div className="mt-1.5 flex items-center gap-1">
                {appRoleLabel ? (
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Vai trò trong ứng dụng · {appRoleLabel}
                  </p>
                ) : isSuperAdmin ? (
                  <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-xs font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                    <ShieldCheck className="h-3 w-3" />
                    Quản trị Hệ thống
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    <UserIcon className="h-3 w-3" />
                    Citizen Developer
                  </span>
                )}
              </div>
            </div>

            <div className="py-1 border-b border-slate-100 dark:border-slate-800 space-y-0.5">
              {appRoleLabel && (
                <Link
                  href="/app"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition"
                >
                  <Layers className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Ứng dụng của bạn</span>
                </Link>
              )}
              <Link
                href="/profile"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition"
              >
                <UserIcon className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>Hồ sơ cá nhân</span>
              </Link>

              {isSuperAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-950/50 transition"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Trang Quản trị Hệ thống</span>
                </Link>
              )}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                {isLoggingOut ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

