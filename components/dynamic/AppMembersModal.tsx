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
  updateRoleAliasesAction,
  type AppMemberItem,
} from "@/server/actions/memberActions";
import { updateEndUserPortalAction } from "@/server/actions/portalActions";
import type { EndUserPortalConfig, RoleAliasesConfig } from "@/lib/schemas/appSpecSchema";
import { getAppRoleLabel } from "@/lib/security/roleLabels";
import type { AppRole } from "@prisma/client";

interface AppMembersModalProps {
  appId: string;
  canManage?: boolean;
  roleAliases?: RoleAliasesConfig;
  onRoleAliasesUpdated?: (aliases: RoleAliasesConfig) => void;
  endUserPortal?: EndUserPortalConfig;
  onEndUserPortalUpdated?: (config: EndUserPortalConfig) => void;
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
  roleAliases,
  onRoleAliasesUpdated,
  endUserPortal,
  onEndUserPortalUpdated,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const [members, setMembers] = useState<AppMemberItem[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [draftAliases, setDraftAliases] = useState<RoleAliasesConfig>(roleAliases ?? {});
  const [isSavingAliases, setIsSavingAliases] = useState(false);

  const [portalEnabled, setPortalEnabled] = useState(Boolean(endUserPortal?.enabled));
  const [portalRole, setPortalRole] = useState<"VIEWER" | "EDITOR">(
    endUserPortal?.defaultRole ?? "VIEWER"
  );
  const [portalDomains, setPortalDomains] = useState(
    (endUserPortal?.allowedEmailDomains ?? []).join(", ")
  );
  const [portalInviteCode, setPortalInviteCode] = useState(endUserPortal?.inviteCode ?? "");
  const [isSavingPortal, setIsSavingPortal] = useState(false);
  const [copiedPortalLink, setCopiedPortalLink] = useState(false);

  useEffect(() => {
    setDraftAliases(roleAliases ?? {});
  }, [roleAliases]);

  useEffect(() => {
    setPortalEnabled(Boolean(endUserPortal?.enabled));
    setPortalRole(endUserPortal?.defaultRole ?? "VIEWER");
    setPortalDomains((endUserPortal?.allowedEmailDomains ?? []).join(", "));
    setPortalInviteCode(endUserPortal?.inviteCode ?? "");
  }, [endUserPortal]);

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
                  <option value="EDITOR">{getAppRoleLabel("EDITOR", draftAliases)} (Editor)</option>
                  <option value="ADMIN">{getAppRoleLabel("ADMIN", draftAliases)} (Admin)</option>
                  <option value="VIEWER">{getAppRoleLabel("VIEWER", draftAliases)} (Viewer)</option>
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
                          <option value="ADMIN">{getAppRoleLabel("ADMIN", draftAliases)}</option>
                          <option value="EDITOR">{getAppRoleLabel("EDITOR", draftAliases)}</option>
                          <option value="VIEWER">{getAppRoleLabel("VIEWER", draftAliases)}</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold border ${roleMeta.badge}`}
                        >
                          {roleMeta.icon}
                          {getAppRoleLabel(member.role, draftAliases)}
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

          {/* Cấu hình tên gọi vai trò theo dự án (Role Aliases) */}
          {canManage && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-center justify-between mb-2.5">
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                    Tên gọi vai trò theo dự án
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tùy chỉnh tên hiển thị (ví dụ: Giám đốc, Giáo vụ, Giảng viên, Sinh viên). Để trống để dùng mặc định.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSavingAliases}
                  onClick={async () => {
                    setIsSavingAliases(true);
                    setMessage(null);
                    const res = await updateRoleAliasesAction(appId, draftAliases);
                    setIsSavingAliases(false);
                    if (res.success && res.roleAliases) {
                      setDraftAliases(res.roleAliases);
                      onRoleAliasesUpdated?.(res.roleAliases);
                      setMessage({ type: "success", text: "Đã lưu tên gọi vai trò cho ứng dụng." });
                    } else {
                      setMessage({ type: "error", text: res.error || "Không thể lưu tên gọi vai trò." });
                    }
                  }}
                  className="text-xs shrink-0"
                >
                  {isSavingAliases ? "Đang lưu..." : "Lưu tên gọi"}
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(["OWNER", "ADMIN", "EDITOR", "VIEWER"] as const).map((roleKey) => (
                  <div key={roleKey} className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {roleKey}
                    </label>
                    <Input
                      value={draftAliases[roleKey] ?? ""}
                      onChange={(e) =>
                        setDraftAliases((prev) => ({ ...prev, [roleKey]: e.target.value }))
                      }
                      placeholder={ROLE_LABELS[roleKey].label}
                      className="h-8 text-xs bg-white dark:bg-slate-900"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cổng tự đăng ký cho người dùng cuối (/portal/[appId]) */}
          {canManage && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                    Cổng tự đăng ký người dùng cuối
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cho phép hàng nghìn người dùng (vd: sinh viên, nhân viên) tự đăng ký vào ứng dụng qua link riêng.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={portalEnabled}
                    onChange={(e) => setPortalEnabled(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Bật cổng</span>
                </label>
              </div>

              {portalEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Vai trò mặc định
                    </label>
                    <select
                      value={portalRole}
                      onChange={(e) => setPortalRole(e.target.value as "VIEWER" | "EDITOR")}
                      className="w-full h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <option value="VIEWER">{getAppRoleLabel("VIEWER", draftAliases)}</option>
                      <option value="EDITOR">{getAppRoleLabel("EDITOR", draftAliases)}</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Giới hạn tên miền email
                    </label>
                    <Input
                      value={portalDomains}
                      onChange={(e) => setPortalDomains(e.target.value)}
                      placeholder="vd: uni.edu.vn, cty.vn"
                      className="h-8 text-xs bg-white dark:bg-slate-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Mã mời / Mã lớp (tùy chọn)
                    </label>
                    <Input
                      value={portalInviteCode}
                      onChange={(e) => setPortalInviteCode(e.target.value)}
                      placeholder="vd: LOP12A"
                      className="h-8 text-xs bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {portalEnabled ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-xs text-blue-600 hover:text-blue-700 px-2"
                    onClick={() => {
                      const url = `${window.location.origin}/portal/${appId}`;
                      navigator.clipboard?.writeText(url);
                      setCopiedPortalLink(true);
                      setTimeout(() => setCopiedPortalLink(false), 2000);
                    }}
                  >
                    {copiedPortalLink ? "Đã copy link!" : `Copy link /portal/${appId}`}
                  </Button>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Cổng đang tắt — người dùng chỉ vào được khi được mời trực tiếp.
                  </span>
                )}

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSavingPortal}
                  onClick={async () => {
                    setIsSavingPortal(true);
                    setMessage(null);
                    const domains = portalDomains
                      .split(",")
                      .map((d) => d.trim())
                      .filter(Boolean);
                    const res = await updateEndUserPortalAction(appId, {
                      enabled: portalEnabled,
                      defaultRole: portalRole,
                      allowedEmailDomains: domains.length > 0 ? domains : undefined,
                      inviteCode: portalInviteCode.trim() || undefined,
                    });
                    setIsSavingPortal(false);
                    if (res.success && res.endUserPortal) {
                      onEndUserPortalUpdated?.(res.endUserPortal);
                      setMessage({ type: "success", text: "Đã lưu cấu hình cổng tự đăng ký." });
                    } else {
                      setMessage({ type: "error", text: res.error || "Không thể lưu cấu hình cổng." });
                    }
                  }}
                  className="text-xs shrink-0"
                >
                  {isSavingPortal ? "Đang lưu..." : "Lưu cấu hình cổng"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

