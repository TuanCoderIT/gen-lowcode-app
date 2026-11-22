import React from "react";
import Link from "next/link";
import { FileQuestion, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mx-auto max-w-md space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 ring-8 ring-slate-100/60">
          <FileQuestion className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            Lỗi 404
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Không tìm thấy trang yêu cầu
          </h1>
          <p className="text-sm leading-relaxed text-slate-500">
            Đường dẫn bạn đang truy cập không tồn tại, đã bị xóa hoặc ứng dụng chưa được khởi tạo.
          </p>
        </div>

        <div>
          <Button asChild className="bg-slate-900 text-white hover:bg-slate-800">
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Quay về trang chủ
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

