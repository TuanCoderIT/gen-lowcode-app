"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AppCopilotMessage,
  AppCopilotResponse,
  sendAppCopilotMessageAction,
} from "@/server/actions/appCopilotActions";
import {
  clearAppCopilotDraft,
  loadAppCopilotDraft,
  saveAppCopilotDraft,
} from "@/lib/utils/copilotDraft";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";

interface AppCopilotDockProps {
  appId: string;
  appName: string;
  accentButtonClass: string;
  onApplyRefine: (refineInstruction: string) => void;
  isApplyingRefine?: boolean;
  refineMessage?: { type: "success" | "error"; text: string } | null;
}

const STARTER_PROMPTS = [
  "Kiểm tra cấu trúc các cột hiện tại",
  "Thêm trường thông tin mới",
  "Thêm cột trạng thái Kanban",
];

export const AppCopilotDock: React.FC<AppCopilotDockProps> = ({
  appId,
  appName,
  accentButtonClass,
  onApplyRefine,
  isApplyingRefine = false,
  refineMessage = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AppCopilotMessage[]>([]);
  const [quickReplies, setQuickReplies] = useState<string[]>(STARTER_PROMPTS);
  const [proposedChange, setProposedChange] = useState<
    AppCopilotResponse["proposedChange"] | null
  >(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoadedDraft, setHasLoadedDraft] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Khôi phục bản nháp theo appId khi mount
  useEffect(() => {
    const draft = loadAppCopilotDraft(appId);
    if (draft && draft.messages.length > 0) {
      setMessages(draft.messages);
      setQuickReplies(
        draft.quickReplies.length > 0 ? draft.quickReplies : STARTER_PROMPTS
      );
      setProposedChange(draft.proposedChange);
    }
    setHasLoadedDraft(true);
  }, [appId]);

  // Tự động lưu nháp mỗi khi hội thoại thay đổi
  useEffect(() => {
    if (!hasLoadedDraft) return;
    if (messages.length > 0) {
      saveAppCopilotDraft(appId, {
        messages,
        quickReplies,
        proposedChange,
      });
    }
  }, [appId, hasLoadedDraft, messages, quickReplies, proposedChange]);

  // Cuộn xuống cuối khi có tin nhắn mới
  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [isOpen, messages, isLoading, proposedChange, quickReplies, refineMessage]);

  const handleSendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isLoading || isApplyingRefine) return;

    setInput("");
    setError(null);
    setQuickReplies([]);

    const updatedMessages: AppCopilotMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const res = await sendAppCopilotMessageAction(
        appId,
        updatedMessages.slice(0, -1),
        text
      );

      if (res.success && res.data) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: res.data!.message },
        ]);
        setQuickReplies(res.data.quickReplies || []);

        if (
          !res.data.isOutOfScope &&
          res.data.mode === "propose_refine" &&
          res.data.proposedChange
        ) {
          setProposedChange(res.data.proposedChange);
        } else if (res.data.isOutOfScope) {
          setProposedChange(null);
        }
      } else {
        setError(res.error || "Không thể xử lý yêu cầu.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi kết nối máy chủ.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    if (isLoading || isApplyingRefine) return;
    clearAppCopilotDraft(appId);
    setMessages([]);
    setQuickReplies(STARTER_PROMPTS);
    setProposedChange(null);
    setError(null);
  };

  const handleApplyProposed = () => {
    if (!proposedChange || isApplyingRefine) return;
    clearAppCopilotDraft(appId);
    onApplyRefine(proposedChange.refineInstruction);
  };

  // Trạng thái thu gọn: nút pill cố định ở chính giữa phía dưới màn hình
  if (!isOpen) {
    return (
      <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-slate-900/20 ring-1 ring-white/20 transition-all hover:-translate-y-0.5 hover:shadow-xl cursor-pointer ${accentButtonClass}`}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Trợ lý AI Nâng cấp &amp; Sửa lỗi</span>
          {messages.length > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
              {messages.length}
            </span>
          )}
        </button>
      </div>
    );
  }

  // Trạng thái mở rộng: Sticky Chat Dock ở chính giữa phía dưới màn hình
  return (
    <div className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-sm">
            <Bot className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
              AI Trợ lý Ứng dụng · {appName}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              Hỏi tìm lỗi, tư vấn và chỉ sửa khi bạn bấm Áp dụng
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              disabled={isLoading || isApplyingRefine}
              title="Làm mới cuộc trò chuyện"
              className="h-7 px-2 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <RotateCcw className="mr-1 h-3.5 w-3.5" />
              Làm mới
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(false)}
            title="Thu gọn xuống dưới"
            className="h-7 px-2 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ChevronDown className="mr-1 h-4 w-4" />
            Ẩn
          </Button>
        </div>
      </div>

      {/* Chat Messages */}
      <div
        ref={scrollRef}
        className="max-h-[42vh] min-h-[180px] overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-white dark:bg-slate-950"
      >
        {messages.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300 space-y-1.5">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Bạn có thể hỏi hoặc yêu cầu AI kiểm tra ứng dụng:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <li>
                <em>&ldquo;Tại sao cột trạng thái lại hiện tên khách hàng?&rdquo;</em>{" "}
                (AI chỉ chẩn đoán, không tự sửa)
              </li>
              <li>
                <em>&ldquo;Thêm trường chữ ký điện tử và ghi chú vào bảng đơn hàng&rdquo;</em>
              </li>
            </ul>
          </div>
        )}

        {messages.map((msg, idx) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={idx}
              className={`flex items-start gap-2.5 ${
                isUser ? "flex-row-reverse" : "flex-row"
              }`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs ${
                  isUser
                    ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                    : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                }`}
              >
                {isUser ? (
                  <User className="h-3.5 w-3.5" />
                ) : (
                  <Bot className="h-3.5 w-3.5" />
                )}
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                  isUser
                    ? "rounded-tr-none bg-blue-600 text-white shadow-xs"
                    : "rounded-tl-none border border-slate-200/70 bg-slate-100 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <Bot className="h-3.5 w-3.5" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-none border border-slate-200/70 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              <span>AI đang kiểm tra cấu trúc ứng dụng...</span>
            </div>
          </div>
        )}

        {/* Proposed Change Card */}
        {proposedChange && (
          <div className="rounded-xl border-2 border-emerald-500/30 bg-emerald-50/50 p-3.5 dark:bg-emerald-950/20 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <Wrench className="h-4 w-4 shrink-0" />
              <span>Đề xuất cập nhật: {proposedChange.title}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {proposedChange.summary}
            </p>
            {proposedChange.affectedFields.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {proposedChange.affectedFields.map((fld, i) => (
                  <span
                    key={i}
                    className="rounded bg-white/90 px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-emerald-200 dark:bg-slate-900 dark:text-slate-300 dark:border-emerald-900"
                  >
                    {fld}
                  </span>
                ))}
              </div>
            )}
            <Button
              type="button"
              size="sm"
              onClick={handleApplyProposed}
              disabled={isApplyingRefine || isLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              {isApplyingRefine ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Đang áp dụng thay đổi vào App...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Áp dụng cập nhật vào App
                </>
              )}
            </Button>
          </div>
        )}

        {refineMessage && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs ${
              refineMessage.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {refineMessage.text}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {/* Quick Replies */}
      {quickReplies.length > 0 && !isLoading && !isApplyingRefine && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 bg-slate-50/80 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/70">
          <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-500" /> Gợi ý:
          </span>
          {quickReplies.map((reply, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(reply)}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-700 cursor-pointer"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Input Footer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-950"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hỏi AI lỗi ở đâu hoặc yêu cầu thêm/sửa trường..."
          disabled={isLoading || isApplyingRefine}
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        />
        <Button
          type="submit"
          size="sm"
          disabled={isLoading || !input.trim() || isApplyingRefine}
          className="h-9 rounded-xl bg-slate-900 px-3.5 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  );
};

