"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Layers, Activity } from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/admin",
    label: "Tổng quan Hệ thống",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/users",
    label: "Quản lý Người dùng",
    icon: Users,
    exact: false,
  },
  {
    href: "/admin/apps",
    label: "Danh mục Ứng dụng",
    icon: Layers,
    exact: false,
  },
  {
    href: "/admin/usage",
    label: "Giám sát AI & Quotas",
    icon: Activity,
    exact: false,
  },
];

export const AdminNav: React.FC = () => {
  const pathname = usePathname();

  return (
    <nav className="flex space-x-1 overflow-x-auto py-2 scrollbar-none">
      {NAV_ITEMS.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname?.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${
              isActive
                ? "bg-purple-50 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 shadow-2xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Icon
              className={`h-4 w-4 ${
                isActive
                  ? "text-purple-600 dark:text-purple-400"
                  : "text-slate-400 dark:text-slate-500"
              }`}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

