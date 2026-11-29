"use client";

import React, { useState, useEffect, useTransition } from "react";
import {
  Users,
  Shield,
  ShieldAlert,
  Crown,
  UserCheck,
  Mail,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  getAppMembersAction,
  inviteAppMemberAction,
  updateAppMemberRoleAction,
  removeAppMemberAction,
  type AppMemberItem,
} from "@/server/actions/memberActions";
import type { AppRole } from "@prisma/client";

interface AppMembersModalProps {
  appId: string;
  canManage?: boolean;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const ROLE_LABELS: Record<
  AppRole,
  { label: string; desc: string; badge: string; icon: React.ReactNode }
> = {
  OWNER: {
    label: "Chủ sở hữu",
    desc: "Toàn quyền quản lý, sửa schema, xóa app và phân quyền",
    badge: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    icon: <Crown className="h-3 w-3 text-amber-600 fill-amber-600" />,
  },
  ADMIN: {
    label: "Quản trị viên",
    desc: "Toàn quyền cấu hình schema AI, CRUD dữ liệu và mời thành viên",
    badge: "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
    icon: <ShieldAlert className="h-3 w-3 text-purple-600" />,
  },
  EDITOR: {
    label: "Biên tập viên",
    desc: "Thêm, sửa, xóa bản ghi dữ liệu, kéo Kanban, Import Excel",
    badge: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
    icon: <UserCheck className="h-3 w-3 text-blue-600" />,
  },
  VIEWER: {
    label: "Người xem",
    desc: "Chỉ xem Bảng dữ liệu và Báo cáo Dashboard, không thể sửa",
    badge: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    icon: <Shield className="h-3 w-3 text-slate-500" />,
  },
};

export const AppMembersModal: React.FC<AppMembersModalProps> = ({
  appId,
  canManage = true,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const [members, setMembers] = useState<AppMemberItem[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"ADMIN" | "EDITOR" | "VIEWER">("EDITOR");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadMembers = async () => {
    setIsLoading(true);
    try {
      const res = await getAppMembersAction(appId);
      if (res.success && res.members) {
        setMembers(res.members);
        setOwnerId(res.ownerId || null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpen = (nextOpen: boolean) => {
    if (setControlledOpen) setControlledOpen(nextOpen);
    else setInternalOpen(nextOpen);
    if (nextOpen) {
      loadMembers();
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadMembers();
      setMessage(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, appId]);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setMessage(null);
    startTransition(async () => {
      const res = await inviteAppMemberAction(appId, inviteEmail, inviteRole);
      if (res.success) {
        setMessage({ type: "success", text: res.message || "Đã thêm thành viên thành công!" });
        setInviteEmail("");
        loadMembers();
      } else {
        setMessage({ type: "error", text: res.error || "Không thể mời thành viên." });
      }
    });
  };

  const handleUpdateRole = (memberId: string, newRole: "ADMIN" | "EDITOR" | "VIEWER") => {
    startTransition(async () => {
      const res = await updateAppMemberRoleAction(appId, memberId, newRole);
      if (res.success) {
        loadMembers();
      } else {
        alert(res.error || "Không thể cập nhật vai trò.");
      }
    });
  };

  const handleRemoveMember = (memberId: string, memberName: string) => {
    if (!confirm(`Bạn có chắc muốn xóa thành viên "${memberName}" khỏi ứng dụng này?`)) return;

    startTransition(async () => {
      const res = await removeAppMemberAction(appId, memberId);
      if (res.success) {
        loadMembers();
      } else {
        alert(res.error || "Không thể xóa thành viên.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpen}>
      {trigger !== null && (
        <DialogTrigger asChild>
          {trigger || (
            <Button
              variant="outline"
              size="sm"
              className="h-8 border-slate-200/80 text-xs shadow-none dark:border-slate-700"
            >
              <Users className="h-3.5 w-3.5 mr-1 text-blue-600" />
              <span className="hidden sm:inline">Thành viên</span>
              <span className="sm:hidden">Nhóm</span>
            </Button>
          )}
        </DialogTrigger>
      )}

      <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-0 overflow-hidden sm:rounded-xl">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/60">
          <DialogHeader className="text-left">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <Users className="h-4 w-4" />
              </div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                Phân quyền & Thành viên Ứng dụng
              </DialogTitle>
            </div>
            <DialogDescription className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Quản lý danh sách người dùng được phép truy cập và phân chia vai trò (Owner, Admin, Editor, Viewer).
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Form Mời thành viên mới (nếu có quyền) */}
          {canManage && (
            <div className="rounded-xl border border-blue-100 bg-blue-50/30 p-4 dark:border-blue-900/40 dark:bg-blue-950/20">
              <p className="font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Mời thành viên mới qua Email
              </p>
              <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="dongnghiep@congty.com hoặc user@genlcdp.dev"
                    disabled={isPending}
                    className="text-xs pl-8 bg-white dark:bg-slate-900"
                    required
                  />
                  <Mail className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                </div>

                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as "ADMIN" | "EDITOR" | "VIEWER")}
                  disabled={isPending}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-2xs focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="EDITOR">Biên tập viên (Editor)</option>
                  <option value="ADMIN">Quản trị viên (Admin)</option>
                  <option value="VIEWER">Người xem (Viewer)</option>
                </select>

                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0"
                >
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 mr-1" />
                  )}
                  Mời vào App
                </Button>
              </form>

              {/* Nút demo nhanh */}
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                <span>Gợi ý demo:</span>
                <button
                  type="button"
                  onClick={() => setInviteEmail("user@genlcdp.dev")}
                  className="text-blue-600 hover:underline font-mono"
                >
                  user@genlcdp.dev
                </button>
              </div>

              {message && (
                <div
                  className={`mt-3 flex items-center gap-2 rounded-lg p-2.5 text-xs ${
                    message.type === "success"
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "border border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                  }`}
                >
                  {message.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  )}
                  <span>{message.text}</span>
                </div>
              )}
            </div>
          )}

          {/* Danh sách thành viên hiện tại */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Danh sách thành viên ({members.length})
              </h3>
              {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white overflow-hidden dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {members.map((member) => {
                const roleMeta = ROLE_LABELS[member.role] || ROLE_LABELS.VIEWER;
                const isOwner = member.role === "OWNER" || member.userId === ownerId;

                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-xs font-bold overflow-hidden">
                        {member.user.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={member.user.image}
                            alt={member.user.name || "Avatar"}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          member.user.name?.[0]?.toUpperCase() || "U"
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {member.user.name || "Chưa đặt tên"}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {member.user.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Badge / Selector Role */}
                      {canManage && !isOwner ? (
                        <select
                          value={member.role}
                          onChange={(e) =>
                            handleUpdateRole(
                              member.id,
                              e.target.value as "ADMIN" | "EDITOR" | "VIEWER"
                            )
                          }
                          disabled={isPending}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <option value="ADMIN">Quản trị viên</option>
                          <option value="EDITOR">Biên tập viên</option>
                          <option value="VIEWER">Người xem</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold border ${roleMeta.badge}`}
                        >
                          {roleMeta.icon}
                          {roleMeta.label}
                        </span>
                      )}

                      {/* Xóa thành viên */}
                      {canManage && !isOwner && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            handleRemoveMember(member.id, member.user.name || member.user.email)
                          }
                          disabled={isPending}
                          className="h-7 w-7 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                          title="Xóa khỏi ứng dụng"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}

              {members.length === 0 && !isLoading && (
                <div className="p-6 text-center text-slate-400 text-xs">
                  Chưa có thành viên nào được phân quyền trong ứng dụng này.
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

