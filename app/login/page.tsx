"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      setError("Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const res = await signIn("credentials", {
          email: email.trim().toLowerCase(),
          password,
          redirect: false,
        });

        if (res?.error) {
          setError("Email hoặc mật khẩu không chính xác. Vui lòng thử lại.");
          return;
        }

        router.push("/");
        router.refresh();
      } catch {
        setError("Đã xảy ra sự cố khi đăng nhập. Vui lòng thử lại.");
      }
    });
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);

    startTransition(async () => {
      try {
        const res = await signIn("credentials", {
          email: demoEmail,
          password: demoPass,
          redirect: false,
        });

        if (res?.error) {
          setError("Không thể đăng nhập tài khoản mẫu. Vui lòng kiểm tra lại seed data.");
          return;
        }

        router.push("/");
        router.refresh();
      } catch {
        setError("Lỗi đăng nhập nhanh.");
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 dark:bg-slate-950">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 mb-6 transition dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại trang chủ
        </Link>

        <div className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Đăng nhập GenLCDP
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nền tảng tạo sinh ứng dụng quản trị doanh nghiệp
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200/80 rounded-2xl sm:px-10 dark:bg-slate-900 dark:border-slate-800">
          {/* Quick Login Bar for Demo */}
          <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 dark:border-blue-900/50 dark:bg-blue-950/20">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900 dark:text-blue-200">
              <Zap className="h-4 w-4 text-amber-500 fill-amber-500" />
              Đăng nhập nhanh 1-Click (Dành cho Demo):
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin("admin@genlcdp.dev", "Admin@123456")}
                disabled={isPending}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-purple-200 bg-white py-2 px-2 text-[11px] font-semibold text-purple-700 shadow-2xs hover:bg-purple-50 transition dark:border-purple-800 dark:bg-slate-800 dark:text-purple-300 dark:hover:bg-purple-950/50"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Super Admin
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin("user@genlcdp.dev", "User@123456")}
                disabled={isPending}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white py-2 px-2 text-[11px] font-semibold text-blue-700 shadow-2xs hover:bg-blue-50 transition dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-blue-950/50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Citizen Dev
              </button>
            </div>
          </div>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-400 dark:bg-slate-900">
                Hoặc đăng nhập bằng email
              </span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label htmlFor="email" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Địa chỉ Email
              </Label>
              <div className="mt-1.5 relative">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@genlcdp.dev"
                  disabled={isPending}
                  className="pl-9 text-xs"
                  required
                />
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <div>
              <Label htmlFor="password" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Mật khẩu
              </Label>
              <div className="mt-1.5 relative">
                <Input
                  id="password"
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

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={isPending}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs py-2 shadow-xs"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : (
                <ArrowRight className="h-4 w-4 mr-1.5" />
              )}
              {isPending ? "Đang xác thực..." : "Đăng nhập hệ thống"}
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Chưa có tài khoản?{" "}
            <Link
              href="/register"
              className="font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400"
            >
              Đăng ký tài khoản mới
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

