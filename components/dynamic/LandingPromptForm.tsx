"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { generateAppAction } from "@/server/actions/aiActions";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, ArrowRight, Lightbulb, Bot, MessageSquareText, History, X } from "lucide-react";
import { AiRequirementChatModal } from "@/components/dynamic/AiRequirementChatModal";
import { clearCopilotDraft, loadCopilotDraft, type CopilotDraft } from "@/lib/utils/copilotDraft";

const SAMPLE_PROMPTS = [
  "Quản lý nhân sự gồm họ tên, email, chức vụ, mức lương, trạng thái làm việc và ngày gia nhập",
  "Quản lý kho hàng gồm mã sản phẩm, tên hàng, danh mục, số lượng tồn, giá bán và ngày nhập",
  "CRM khách hàng gồm tên công ty, người liên hệ, email, số điện thoại, giá trị hợp đồng và giai đoạn chốt deal",
  "Quản lý tác vụ gồm tên công việc, người phụ trách, độ ưu tiên, hạn hoàn thành và tiến độ",
];

export const LandingPromptForm: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [savedDraft, setSavedDraft] = useState<CopilotDraft | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    setSavedDraft(loadCopilotDraft());
  }, [isChatModalOpen]);

  const handleResumeDraft = () => {
    if (!savedDraft) return;
    setPrompt(savedDraft.initialPrompt);
    setError(null);
    setIsChatModalOpen(true);
  };

  const handleDiscardDraft = () => {
    clearCopilotDraft();
    setSavedDraft(null);
  };

  const handleOpenChat = (customPrompt?: string) => {
    const targetPrompt = (customPrompt || prompt).trim();
    if (!targetPrompt) {
      setError("Vui lòng nhập ý tưởng ứng dụng bạn muốn tạo trước khi trao đổi cùng AI.");
      return;
    }
    if (customPrompt) {
      setPrompt(customPrompt);
    }
    setError(null);
    setIsChatModalOpen(true);
  };

  const handleGenerate = (customPrompt?: string) => {
    const targetPrompt = (customPrompt || prompt).trim();
    if (!targetPrompt) {
      setError("Vui lòng nhập mô tả ứng dụng bạn muốn tạo.");
      return;
    }

    // Nếu prompt quá ngắn (dưới 15 ký tự hoặc dưới 3 từ), ưu tiên mở AI Chat tư vấn làm rõ
    if (targetPrompt.length < 15 || targetPrompt.split(/\s+/).length < 3) {
      handleOpenChat(targetPrompt);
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
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <Sparkles className="h-4 w-4" />
            <span>Khởi tạo phần mềm bằng ngôn ngữ tự nhiên</span>
          </div>
          <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
            Hỗ trợ bởi AI Business Analyst Co-pilot
          </span>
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
            Gemini Flash • Vercel AI SDK • An toàn kiểu dữ liệu 100%
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
            {/* Button Tư vấn cùng AI BA */}
            <Button
              size="lg"
              type="button"
              onClick={() => handleOpenChat()}
              disabled={isPending || !prompt.trim()}
              className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-md shadow-blue-500/20 px-5"
            >
              <Bot className="mr-2 h-4 w-4" />
              Tư vấn & Làm rõ cùng AI
              <span className="ml-1.5 text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full font-bold">
                Khuyên dùng
              </span>
            </Button>

            {/* Button Tạo Ngay 1-Click */}
            <Button
              size="lg"
              type="button"
              variant="outline"
              onClick={() => handleGenerate()}
              disabled={isPending || !prompt.trim()}
              className="w-full sm:w-auto border-slate-300 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang khởi tạo...
                </>
              ) : (
                <>
                  Tạo nhanh 1-Click
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {savedDraft && savedDraft.messages.length > 0 && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/30 dark:text-blue-200">
            <div className="flex items-center gap-2 min-w-0">
              <History className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span className="truncate">
                Bạn có phiên tư vấn AI BA đang dở:{" "}
                <strong className="font-semibold">&ldquo;{savedDraft.initialPrompt}&rdquo;</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleResumeDraft}
                disabled={isPending}
                className="h-7 px-2.5 text-xs bg-blue-600 text-white hover:bg-blue-700"
              >
                Tiếp tục chat
              </Button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                title="Xóa bản nháp"
                className="p-1 text-blue-500 hover:text-blue-700 dark:hover:text-blue-300 rounded-md cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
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
                handleOpenChat(sample);
              }}
              className="group cursor-pointer rounded-xl border border-slate-200/80 bg-white p-3 text-left text-xs text-slate-700 shadow-sm transition-all hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/30"
            >
              <span className="line-clamp-2">{sample}</span>
              <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-blue-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-blue-400">
                Thảo luận ý tưởng này <MessageSquareText className="h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* AI Requirement Chat Modal */}
      <AiRequirementChatModal
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
        initialPrompt={prompt}
        onBuildApp={(finalPrompt) => {
          setIsChatModalOpen(false);
          handleGenerate(finalPrompt);
        }}
        isBuildingApp={isPending}
      />
    </div>
  );
};

