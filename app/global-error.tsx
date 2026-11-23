"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { captureException } from "@/server/services/logger";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureException(error, {
      digest: error.digest,
      scope: "global_root_layout_error",
    });
  }, [error]);

  return (
    <html lang="vi">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 p-4 font-sans text-slate-900 antialiased">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-lg space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-8 ring-rose-50/50">
            <AlertTriangle className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              Sự cố hệ thống nghiêm trọng
            </h1>
            <p className="text-sm leading-relaxed text-slate-500">
              Đã phát sinh ngoại lệ ở cấp độ khung nhìn chính. Vui lòng thử tải lại trang hoặc liên hệ quản trị viên.
            </p>
            {error.digest && (
              <p className="rounded-md bg-slate-100 p-1.5 font-mono text-[11px] text-slate-600">
                Mã lỗi: {error.digest}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex w-full items-center justify-center rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Tải lại ứng dụng
          </button>
        </div>
      </body>
    </html>
  );
}

