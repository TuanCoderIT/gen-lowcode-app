"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  Ticket,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  joinPortalExistingSessionAction,
  registerAndJoinPortalAction,
} from "@/server/actions/portalActions";

interface PortalAuthFormProps {
  appId: string;
  appName: string;
  welcomeTitle?: string;
  welcomeDescription?: string;
  defaultRoleLabel: string;
  requiresInviteCode: boolean;
  allowedEmailDomains: string[];
}

export const PortalAuthForm: React.FC<PortalAuthFormProps> = ({
  appId,
  appName,
  welcomeTitle,
  welcomeDescription,
  defaultRoleLabel,
  requiresInviteCode,
  allowedEmailDomains,
}) => {
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    if (mode === "register" && name.trim().length < 2) {
      setError("Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự).");
      return;
    }

    startTransition(async () => {
      try {
        const normalizedEmail = email.trim().toLowerCase();

        if (mode === "register") {
          const regRes = await registerAndJoinPortalAction({
            appId,
            name: name.trim(),
            email: normalizedEmail,
            password,
            inviteCode: inviteCode.trim() || undefined,
          });
          if (!regRes.success) {
            setError(regRes.error || "Không thể đăng ký tham gia.");
            return;
          }
        }

        const signInRes = await signIn("credentials", {
          email: normalizedEmail,
          password,
          redirect: false,
        });

        if (signInRes?.error) {
          setError("Email hoặc mật khẩu không chính xác.");
          return;
        }

        if (mode === "login") {
          const joinRes = await joinPortalExistingSessionAction(
            appId,
            inviteCode.trim() || undefined
          );
          if (!joinRes.success) {
            setError(joinRes.error || "Không thể tham gia ứng dụng.");
            return;
          }
        }

        router.push(`/app/${appId}`);
        router.refresh();
      } catch {
        setError("Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng thử lại.");
      }
    });
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {welcomeTitle || appName}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {welcomeDescription ||
            `Cổng đăng ký & đăng nhập dành riêng cho vai trò ${defaultRoleLabel}.`}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 mb-5 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === "register"
                ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-slate-100"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            Đăng ký mới
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === "login"
                ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-slate-100"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            Đã có tài khoản
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <Label htmlFor="portal-name" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Họ và tên
              </Label>
              <div className="mt-1.5 relative">
                <Input
                  id="portal-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  disabled={isPending}
                  className="pl-9 text-xs"
                  required
                />
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="portal-email" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Email
            </Label>
            <div className="mt-1.5 relative">
              <Input
                id="portal-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  allowedEmailDomains.length > 0
                    ? `ten@${allowedEmailDomains[0]}`
                    : "email@congty.vn"
                }
                disabled={isPending}
                className="pl-9 text-xs"
                required
              />
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>
            {allowedEmailDomains.length > 0 && (
              <p className="mt-1 text-[11px] text-slate-500">
                Chỉ chấp nhận tên miền: {allowedEmailDomains.map((d) => `@${d}`).join(", ")}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="portal-password" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Mật khẩu
            </Label>
            <div className="mt-1.5 relative">
              <Input
                id="portal-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isPending}
                className="pl-9 text-xs"
                required
              />
              <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>
          </div>

          {requiresInviteCode && (
            <div>
              <Label htmlFor="portal-code" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Mã mời / Mã lớp
              </Label>
              <div className="mt-1.5 relative">
                <Input
                  id="portal-code"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Nhập mã xác thực do quản trị viên cấp"
                  disabled={isPending}
                  className="pl-9 text-xs"
                  required={mode === "register"}
                />
                <Ticket className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={isPending}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs py-2"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : (
              <ArrowRight className="h-4 w-4 mr-1.5" />
            )}
            {isPending
              ? "Đang xử lý..."
              : mode === "register"
              ? `Đăng ký & Vào ${appName}`
              : `Đăng nhập & Vào ${appName}`}
          </Button>
        </form>
      </div>
    </div>
  );
};

