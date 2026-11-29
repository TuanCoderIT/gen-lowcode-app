"use client";

import React, { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SessionProvider, useSession } from "next-auth/react";
import { format } from "date-fns";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  Database,
  KeyRound,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  changePasswordAction,
  updateProfileAction,
  uploadAvatarAction,
  type UserProfileData,
} from "@/server/actions/profileActions";

interface ProfileClientViewProps {
  initialData: UserProfileData;
}

const ROLE_LABELS: Record<string, string> = {
  OWNER: "Chủ sở hữu",
  ADMIN: "Quản trị viên",
  EDITOR: "Biên tập viên",
  VIEWER: "Chỉ xem",
};

const ProfileContent: React.FC<ProfileClientViewProps> = ({ initialData }) => {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialData.user.name || "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialData.user.image
  );
  const [profileMsg, setProfileMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [isUploadingAvatar, startUploadTransition] = useTransition();
  const [isSavingProfile, startProfileTransition] = useTransition();
  const [isChangingPassword, startPasswordTransition] = useTransition();

  const isSuperAdmin = initialData.user.platformRole === "SUPER_ADMIN";
  const initials = (name || initialData.user.email)
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProfileMsg(null);
    const formData = new FormData();
    formData.append("file", file);

    startUploadTransition(async () => {
      const res = await uploadAvatarAction(formData);
      if (res.success && res.url) {
        setAvatarUrl(res.url);
        await updateSession({ name: name.trim() || initialData.user.name, image: res.url });
        setProfileMsg({
          type: "success",
          text: "Đã cập nhật ảnh đại diện thành công.",
        });
        router.refresh();
      } else {
        setProfileMsg({
          type: "error",
          text: res.error || "Không thể tải ảnh đại diện.",
        });
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    });
  };

  const handleRemoveAvatar = () => {
    setProfileMsg(null);
    startUploadTransition(async () => {
      const res = await updateProfileAction({
        name: name.trim() || initialData.user.name || "Người dùng",
        image: null,
      });
      if (res.success) {
        setAvatarUrl(null);
        await updateSession({ name: res.user?.name ?? name, image: null });
        setProfileMsg({
          type: "success",
          text: "Đã gỡ ảnh đại diện.",
        });
        router.refresh();
      } else {
        setProfileMsg({
          type: "error",
          text: res.error || "Không thể gỡ ảnh đại diện.",
        });
      }
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);

    startProfileTransition(async () => {
      const res = await updateProfileAction({ name });
      if (res.success && res.user) {
        await updateSession({
          name: res.user.name,
          image: res.user.image,
        });
        setProfileMsg({
          type: "success",
          text: "Đã lưu thông tin hồ sơ.",
        });
        router.refresh();
      } else {
        setProfileMsg({
          type: "error",
          text: res.error || "Không thể lưu thông tin.",
        });
      }
    });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    startPasswordTransition(async () => {
      const res = await changePasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordMsg({
          type: "success",
          text: "Đổi mật khẩu thành công.",
        });
      } else {
        setPasswordMsg({
          type: "error",
          text: res.error || "Không thể đổi mật khẩu.",
        });
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Trang chủ
            </Link>
            <div className="hidden sm:block">
              <p className="text-sm font-bold tracking-tight">Hồ sơ cá nhân</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Quản lý thông tin tài khoản và thống kê hoạt động
              </p>
            </div>
          </div>

          {isSuperAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-purple-700"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Super Admin Portal
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Avatar + Role + Personal Stats */}
          <div className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative mx-auto h-24 w-24">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-2xl font-bold text-white ring-4 ring-slate-100 dark:bg-slate-800 dark:ring-slate-800">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={name || "Avatar"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  title="Tải ảnh đại diện mới"
                  className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60 dark:border-slate-900"
                >
                  {isUploadingAvatar ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>

              <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
                {name || "Người dùng"}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {initialData.user.email}
              </p>

              <div className="mt-3 flex items-center justify-center gap-2">
                {isSuperAdmin ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Super Admin
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Citizen Developer
                  </span>
                )}
              </div>

              <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <Calendar className="h-3.5 w-3.5" />
                Tham gia từ{" "}
                {format(new Date(initialData.user.createdAt), "dd/MM/yyyy")}
              </p>

              {avatarUrl && (
                <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={isUploadingAvatar}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Gỡ ảnh đại diện
                  </button>
                </div>
              )}
            </section>

            {/* Personal Stats */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Thống kê cá nhân
              </h2>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                      <Layers className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Ứng dụng sở hữu
                    </span>
                  </div>
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    {initialData.stats.ownedAppsCount}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                      <Users className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Ứng dụng tham gia
                    </span>
                  </div>
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    {initialData.stats.joinedAppsCount}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                      <Database className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Bản ghi đã tạo
                    </span>
                  </div>
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    {initialData.stats.totalRecordsCreated}
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Edit Info, Change Password, Recent Apps */}
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Thông tin tài khoản
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Cập nhật tên hiển thị và ảnh đại diện (PNG, JPG, WEBP, GIF tối đa 2MB).
              </p>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label
                      htmlFor="profile-name"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Họ và tên
                    </Label>
                    <Input
                      id="profile-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nhập họ tên của bạn"
                      disabled={isSavingProfile}
                      className="mt-1.5 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="profile-email"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Email đăng nhập
                    </Label>
                    <Input
                      id="profile-email"
                      value={initialData.user.email}
                      disabled
                      className="mt-1.5 bg-slate-50 text-xs text-slate-500 dark:bg-slate-800/60"
                    />
                  </div>
                </div>

                {profileMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs ${
                      profileMsg.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                    }`}
                  >
                    {profileMsg.type === "success" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{profileMsg.text}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={isSavingProfile}
                    className="bg-blue-600 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    {isSavingProfile && (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    )}
                    Lưu thay đổi
                  </Button>
                </div>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-amber-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Đổi mật khẩu
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Mật khẩu mới cần có ít nhất 6 ký tự để bảo vệ tài khoản của bạn.
              </p>

              <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                <div>
                  <Label
                    htmlFor="current-password"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Mật khẩu hiện tại
                  </Label>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={isChangingPassword}
                    className="mt-1.5 text-xs"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label
                      htmlFor="new-password"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Mật khẩu mới
                    </Label>
                    <Input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      disabled={isChangingPassword}
                      className="mt-1.5 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="confirm-password"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Xác nhận mật khẩu mới
                    </Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      disabled={isChangingPassword}
                      className="mt-1.5 text-xs"
                      required
                    />
                  </div>
                </div>

                {passwordMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs ${
                      passwordMsg.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                    }`}
                  >
                    {passwordMsg.type === "success" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{passwordMsg.text}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={isChangingPassword}
                    className="text-xs font-medium"
                  >
                    {isChangingPassword && (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    )}
                    Cập nhật mật khẩu
                  </Button>
                </div>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Ứng dụng của tôi gần đây
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Các ứng dụng bạn đang sở hữu hoặc tham gia quản trị.
                  </p>
                </div>
                <Link
                  href="/"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Xem trên trang chủ
                </Link>
              </div>

              {initialData.recentApps.length > 0 ? (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {initialData.recentApps.map((app) => (
                    <Link
                      key={app.appId}
                      href={`/app/${app.appId}`}
                      className="group flex flex-col justify-between rounded-xl border border-slate-200/80 p-4 transition hover:border-blue-300 hover:bg-blue-50/30 dark:border-slate-800 dark:hover:border-blue-700 dark:hover:bg-blue-950/20"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-xs font-bold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                            {app.appName}
                          </h3>
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {ROLE_LABELS[app.role] || app.role}
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                          {app.description || "Ứng dụng quản trị dữ liệu GenLCDP."}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-400 dark:border-slate-800">
                        <span>{app.recordCount} bản ghi</span>
                        <ArrowRight className="h-3.5 w-3.5 text-blue-600 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Bạn chưa sở hữu hoặc tham gia ứng dụng nào. Hãy quay lại{" "}
                  <Link href="/" className="font-semibold text-blue-600 underline">
                    Trang chủ
                  </Link>{" "}
                  để khởi tạo ứng dụng đầu tiên!
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export const ProfileClientView: React.FC<ProfileClientViewProps> = ({
  initialData,
}) => {
  return (
    <SessionProvider>
      <ProfileContent initialData={initialData} />
    </SessionProvider>
  );
};

