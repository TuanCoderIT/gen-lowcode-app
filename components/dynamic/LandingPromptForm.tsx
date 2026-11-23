"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { generateAppAction } from "@/server/actions/aiActions";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, ArrowRight, Lightbulb } from "lucide-react";

const SAMPLE_PROMPTS = [
  "Quản lý nhân sự gồm họ tên, email, chức vụ, mức lương, trạng thái làm việc và ngày gia nhập",
  "Quản lý kho hàng gồm mã sản phẩm, tên hàng, danh mục, số lượng tồn, giá bán và ngày nhập",
  "CRM khách hàng gồm tên công ty, người liên hệ, email, số điện thoại, giá trị hợp đồng và giai đoạn chốt deal",
  "Quản lý tác vụ gồm tên công việc, người phụ trách, độ ưu tiên, hạn hoàn thành và tiến độ",
];

export const LandingPromptForm: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleGenerate = (customPrompt?: string) => {
    const targetPrompt = (customPrompt || prompt).trim();
    if (!targetPrompt) {
      setError("Vui lòng nhập mô tả ứng dụng bạn muốn tạo.");
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const res = await generateAppAction(targetPrompt);
        if (res.success && res.app?.appId) {
          router.push(`/app/${res.app.appId}`);
        } else {
          setError(res.error || "Không thể khởi tạo ứng dụng, vui lòng thử lại.");
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Lỗi hệ thống";
        setError(msg);
      }
    });
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      {/* Prompt Card */}
      <div className="relative rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <Sparkles className="h-4 w-4" />
          <span>Nhập yêu cầu bằng ngôn ngữ tự nhiên</span>
        </div>

        <textarea
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Mô tả ứng dụng bạn cần... Ví dụ: Tạo app quản lý phòng khám nha khoa gồm tên bệnh nhân, số điện thoại, bác sĩ phụ trách, ngày hẹn, tiền sử bệnh và chi phí khám..."
          disabled={isPending}
          className="w-full resize-none rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-base dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />

        <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="text-center text-xs text-slate-400 sm:text-left">
            Gemini Flash • Vercel AI SDK • An toàn kiểu dữ liệu
          </div>
          <Button
            size="lg"
            onClick={() => handleGenerate()}
            disabled={isPending || !prompt.trim()}
            className="w-full bg-slate-900 px-6 font-semibold text-white shadow-sm hover:bg-slate-800 sm:w-auto dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                AI đang thiết kế App...
              </>
            ) : (
              <>
                Tạo Ứng Dụng Ngay
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {/* Suggested Quick Prompts */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 px-1 text-xs font-medium text-slate-500">
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
          <span>Gợi ý mẫu thử nhanh:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SAMPLE_PROMPTS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isPending}
              onClick={() => {
                setPrompt(sample);
                handleGenerate(sample);
              }}
              className="group cursor-pointer rounded-xl border border-slate-200/80 bg-white p-3 text-left text-xs text-slate-700 shadow-sm transition-all hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/30"
            >
              <span className="line-clamp-2">{sample}</span>
              <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-blue-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-blue-400">
                Dùng mẫu này <ArrowRight className="h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

