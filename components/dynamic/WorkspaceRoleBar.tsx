"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, UserCheck, Eye, Briefcase, ChevronDown } from "lucide-react";
import type { RoleAliasesConfig } from "@/lib/schemas/appSpecSchema";

export type UserRole = "admin" | "editor" | "viewer";

interface WorkspaceRoleBarProps {
  currentWorkspace: string;
  onWorkspaceChange: (workspace: string) => void;
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  roleAliases?: RoleAliasesConfig;
}

const ROLES: {
  id: UserRole;
  label: string;
  desc: string;
  badgeClass: string;
  activeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "admin",
    label: "Quản trị viên",
    desc: "Toàn quyền: Thêm, Sửa, Xóa và Đổi Schema AI",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800",
    activeClass: "bg-purple-600 text-white shadow-sm ring-1 ring-purple-600",
    icon: ShieldCheck,
  },
  {
    id: "editor",
    label: "Biên tập",
    desc: "Thêm, Sửa, Xóa bản ghi (Không đổi Schema AI)",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
    activeClass: "bg-blue-600 text-white shadow-sm ring-1 ring-blue-600",
    icon: UserCheck,
  },
  {
    id: "viewer",
    label: "Chỉ xem",
    desc: "Chỉ đọc dữ liệu (Ẩn mọi thao tác chỉnh sửa)",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    activeClass: "bg-slate-700 text-white shadow-sm ring-1 ring-slate-700",
    icon: Eye,
  },
];

const PRESET_WORKSPACES = [
  { id: "default", label: "Mặc định (default)" },
  { id: "kinh_doanh", label: "Kinh Doanh (Sales)" },
  { id: "nhan_su", label: "Nhân Sự (HR)" },
  { id: "kho_hang", label: "Kho & Vận Hành (Ops)" },
];

export const WorkspaceRoleBar: React.FC<WorkspaceRoleBarProps> = ({
  currentWorkspace,
  onWorkspaceChange,
  currentRole,
  onRoleChange,
  roleAliases,
}) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleRoleSelect = (role: UserRole) => {
    onRoleChange(role);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("genlcdp_user_role", role);
      } catch (err) {
        console.warn("Could not save role to localStorage", err);
      }
    }
  };

  const handleWorkspaceSelect = (ws: string) => {
    onWorkspaceChange(ws);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("genlcdp_workspace", ws);
      } catch (err) {
        console.warn("Could not save workspace to localStorage", err);
      }
    }
  };

  if (!isMounted) {
    return (
      <div className="h-10 bg-slate-100/60 dark:bg-slate-900/40 border-b border-slate-200/60 dark:border-slate-800 animate-pulse" />
    );
  }

  const activeRoleConfig = ROLES.find((r) => r.id === currentRole) || ROLES[0];

  return (
    <div className="bg-slate-50 border-b border-slate-200/80 px-3 sm:px-4 py-2 sm:py-1.5 text-xs text-slate-700 dark:bg-slate-900/60 dark:border-slate-800 dark:text-slate-300">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Workspace Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
            <Briefcase className="h-3.5 w-3.5 text-slate-500" />
            Không gian làm việc:
          </span>
          <div className="relative inline-flex items-center">
            <select
              value={currentWorkspace}
              onChange={(e) => handleWorkspaceSelect(e.target.value)}
              className="appearance-none bg-white border border-slate-200 rounded-md py-1 pl-2.5 pr-7 text-xs font-semibold text-slate-800 shadow-2xs hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {PRESET_WORKSPACES.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.label}
                </option>
              ))}
              {!PRESET_WORKSPACES.some((w) => w.id === currentWorkspace) && (
                <option value={currentWorkspace}>{currentWorkspace}</option>
              )}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-slate-400" />
          </div>
        </div>

        {/* Role Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Vai trò:
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs dark:border-slate-800 dark:bg-slate-950">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isActive = currentRole === role.id;
              const roleKey = role.id.toUpperCase() as "ADMIN" | "EDITOR" | "VIEWER";
              const displayLabel = roleAliases?.[roleKey]?.trim() || role.label;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSelect(role.id)}
                  title={role.desc}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                    isActive
                      ? role.activeClass
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{displayLabel}</span>
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline-block text-[11px] text-slate-500 dark:text-slate-400 italic">
            ({activeRoleConfig.desc})
          </span>
        </div>
      </div>
    </div>
  );
};

