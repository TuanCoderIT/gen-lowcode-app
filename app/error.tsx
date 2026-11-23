"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw, Home } from "lucide-react";
import { captureException } from "@/server/services/logger";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureException(error, {
      digest: error.digest,
      scope: "root_error_boundary",
    });
  }, [error]);

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mx-auto max-w-md space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-8 ring-rose-50/50">
          <AlertCircle className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Đã xảy ra sự cố không mong muốn
          </h1>
          <p className="text-sm leading-relaxed text-slate-500">
            Hệ thống đã tự động ghi nhận nhật ký lỗi. Bạn có thể thử tải lại hành động hoặc quay về trang chủ.
          </p>
          {error.digest && (
            <p className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-500">
              Mã theo dõi lỗi: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            onClick={() => reset()}
            className="w-full sm:w-auto bg-slate-900 text-white hover:bg-slate-800"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Thử lại
          </Button>

          <Button
            asChild
            variant="outline"
            className="w-full sm:w-auto border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Về trang chủ
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

