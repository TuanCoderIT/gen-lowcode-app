"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  ChatMessage,
  RequirementChatResponse,
  sendRequirementChatMessageAction,
} from "@/server/actions/requirementChatActions";
import {
  Bot,
  User,
  Sparkles,
  Send,
  Loader2,
  Rocket,
  CheckCircle2,
  Layers,
  ListChecks,
  Kanban,
  Globe2,
  FastForward,
  Palette,
  RotateCcw,
} from "lucide-react";
import {
  clearCopilotDraft,
  loadCopilotDraft,
  saveCopilotDraft,
} from "@/lib/utils/copilotDraft";

interface AiRequirementChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt: string;
  onBuildApp: (finalPrompt: string) => void;
  isBuildingApp?: boolean;
}

const THEME_COLORS: Record<string, { label: string; class: string }> = {
  blue: { label: "Xanh dương (Blue)", class: "bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300" },
  emerald: { label: "Xanh ngọc (Emerald)", class: "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300" },
  violet: { label: "Tím (Violet)", class: "bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950 dark:text-violet-300" },
  amber: { label: "Hổ phách (Amber)", class: "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300" },
  rose: { label: "Hồng đào (Rose)", class: "bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300" },
};

export const AiRequirementChatModal: React.FC<AiRequirementChatModalProps> = ({
  isOpen,
  onClose,
  initialPrompt,
  onBuildApp,
  isBuildingApp = false,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [summary, setSummary] = useState<RequirementChatResponse["summary"] | null>(null);
  const [enrichedPrompt, setEnrichedPrompt] = useState<string | null>(null);
  const [isOutOfScope, setIsOutOfScope] = useState(false);
  const [isRestoredDraft, setIsRestoredDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const hasInitializedRef = useRef(false);

  // Auto scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, summary, quickReplies]);

  // Persist draft whenever conversation state updates while modal is open
  useEffect(() => {
    if (isOpen && messages.length > 0 && initialPrompt.trim()) {
      saveCopilotDraft({
        initialPrompt: initialPrompt.trim(),
        messages,
        quickReplies,
        summary,
        enrichedPrompt,
      });
    }
  }, [isOpen, initialPrompt, messages, quickReplies, summary, enrichedPrompt]);

  // Initial trigger when modal opens (restore draft if matching, otherwise start fresh)
  useEffect(() => {
    if (isOpen && !hasInitializedRef.current && initialPrompt.trim()) {
      hasInitializedRef.current = true;
      const trimmedPrompt = initialPrompt.trim();
      const existingDraft = loadCopilotDraft();

      if (
        existingDraft &&
        existingDraft.initialPrompt.trim() === trimmedPrompt &&
        existingDraft.messages.length > 0
      ) {
        setMessages(existingDraft.messages);
        setQuickReplies(existingDraft.quickReplies);
        setSummary(existingDraft.summary);
        setEnrichedPrompt(existingDraft.enrichedPrompt);
        setIsRestoredDraft(true);
        setIsOutOfScope(false);
        setError(null);
      } else {
        setIsRestoredDraft(false);
        startConversation(trimmedPrompt);
      }
    } else if (!isOpen) {
      // Reset in-memory state on close (draft stays in localStorage)
      hasInitializedRef.current = false;
      setMessages([]);
      setInput("");
      setIsLoading(false);
      setQuickReplies([]);
      setSummary(null);
      setEnrichedPrompt(null);
      setIsOutOfScope(false);
      setIsRestoredDraft(false);
      setError(null);
    }
  }, [isOpen, initialPrompt]);

  const startConversation = async (promptText: string) => {
    setIsLoading(true);
    setError(null);
    setIsOutOfScope(false);

    const initialUserMsg: ChatMessage = {
      role: "user",
      content: promptText,
    };
    setMessages([initialUserMsg]);

    try {
      const res = await sendRequirementChatMessageAction([], promptText);
      if (res.success && res.data) {
        setMessages([
          initialUserMsg,
          { role: "assistant", content: res.data.message },
        ]);
        setQuickReplies(res.data.quickReplies || []);
        setIsOutOfScope(Boolean(res.data.isOutOfScope));
        if (!res.data.isOutOfScope && res.data.isReadyToBuild && res.data.summary) {
          setSummary(res.data.summary);
          setEnrichedPrompt(res.data.enrichedPrompt || promptText);
        }
      } else {
        setError(res.error || "Không thể khởi động trợ lý BA.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi kết nối");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    const text = textToSend.trim();
    if (!text || isLoading) return;

    setInput("");
    setError(null);
    setQuickReplies([]);
    setIsRestoredDraft(false);

    const updatedMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const res = await sendRequirementChatMessageAction(
        updatedMessages.slice(0, -1),
        text
      );

      if (res.success && res.data) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: res.data!.message },
        ]);
        setQuickReplies(res.data.quickReplies || []);
        setIsOutOfScope(Boolean(res.data.isOutOfScope));
        if (!res.data.isOutOfScope && res.data.isReadyToBuild && res.data.summary) {
          setSummary(res.data.summary);
          setEnrichedPrompt(res.data.enrichedPrompt || text);
        }
      } else {
        setError(res.error || "Không thể xử lý phản hồi.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi kết nối");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    if (isLoading || isBuildingApp) return;
    clearCopilotDraft();
    setMessages([]);
    setQuickReplies([]);
    setSummary(null);
    setEnrichedPrompt(null);
    setIsOutOfScope(false);
    setIsRestoredDraft(false);
    setError(null);
    if (initialPrompt.trim()) {
      startConversation(initialPrompt.trim());
    }
  };

  const handleFinalBuild = () => {
    const finalPrompt = enrichedPrompt || initialPrompt;
    clearCopilotDraft();
    onBuildApp(finalPrompt);
  };

  const handleBypass = () => {
    clearCopilotDraft();
    onBuildApp(initialPrompt);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Header */}
        <DialogHeader className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-slate-100">
                  AI Business Analyst Co-pilot
                  <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Tư vấn nghiệp vụ
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Làm rõ yêu cầu và quy trình để ứng dụng sinh ra chuẩn xác 100%
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 mr-6">
              {messages.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetChat}
                  disabled={isLoading || isBuildingApp}
                  title="Bắt đầu cuộc hội thoại mới"
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <RotateCcw className="mr-1 h-3.5 w-3.5" />
                  Làm mới
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleBypass}
                disabled={isBuildingApp}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                <FastForward className="mr-1 h-3.5 w-3.5 text-amber-500" />
                Bỏ qua & Tạo ngay
              </Button>
            </div>
          </div>
          {isRestoredDraft && (
            <div className="mt-2 text-[11px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/60 rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5 w-fit">
              <Sparkles className="h-3 w-3" />
              Đã khôi phục lịch sử trò chuyện trước đó — bạn có thể tiếp tục trao đổi ngay.
            </div>
          )}
        </DialogHeader>

        {/* Chat Messages Body */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-white dark:bg-slate-950 min-h-[320px] max-h-[50vh]"
        >
          {messages.map((msg, index) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={index}
                className={`flex gap-3 items-start ${
                  isUser ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-semibold ${
                    isUser
                      ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                      : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                <div
                  className={`rounded-2xl p-3.5 text-sm max-w-[85%] leading-relaxed ${
                    isUser
                      ? "bg-blue-600 text-white rounded-tr-none shadow-sm"
                      : "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200 rounded-tl-none border border-slate-200/60 dark:border-slate-800"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex gap-3 items-start">
              <div className="h-8 w-8 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-none bg-slate-100 dark:bg-slate-900 p-3.5 text-sm text-slate-500 border border-slate-200/60 dark:border-slate-800 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span>AI BA đang phân tích nghiệp vụ...</span>
              </div>
            </div>
          )}

          {/* Design Summary Card when Ready */}
          {summary && (
            <div className="mt-4 rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-b from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-slate-900 p-5 shadow-lg space-y-4 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-emerald-200/60 dark:border-emerald-800/60">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-bold text-sm text-emerald-900 dark:text-emerald-200">
                    Bản Tóm Tắt Thiết Kế Ứng Dụng (Đã Sẵn Sàng)
                  </span>
                </div>
                {summary.theme && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                      THEME_COLORS[summary.theme]?.class || ""
                    }`}
                  >
                    <Palette className="h-3 w-3" />
                    {THEME_COLORS[summary.theme]?.label || summary.theme}
                  </span>
                )}
              </div>

              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    📱 Tên ứng dụng:
                  </span>{" "}
                  <span className="font-bold text-slate-900 dark:text-slate-100 text-base">
                    {summary.appName}
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">{summary.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl bg-white/80 dark:bg-slate-950/80 p-3 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 text-xs">
                      <Layers className="h-3.5 w-3.5 text-blue-500" />
                      <span>Thực thể / Bảng dữ liệu:</span>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {summary.coreEntities.map((ent, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded text-[11px] font-medium"
                        >
                          {ent}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/80 dark:bg-slate-950/80 p-3 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 text-xs">
                      <ListChecks className="h-3.5 w-3.5 text-indigo-500" />
                      <span>Trường thông tin chính:</span>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {summary.keyFields.map((fld, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded text-[11px]"
                        >
                          {fld}
                        </span>
                      ))}
                    </div>
                  </div>

                  {summary.workflowStages && summary.workflowStages.length > 0 && (
                    <div className="rounded-xl bg-white/80 dark:bg-slate-950/80 p-3 border border-slate-200/80 dark:border-slate-800 space-y-1 sm:col-span-2">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 text-xs">
                        <Kanban className="h-3.5 w-3.5 text-amber-500" />
                        <span>Quy trình chuyển trạng thái Kanban:</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                        {summary.workflowStages.map((stage, idx) => (
                          <React.Fragment key={idx}>
                            <span className="bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded font-medium text-[11px]">
                              {stage}
                            </span>
                            {idx < summary.workflowStages!.length - 1 && (
                              <span className="text-slate-400">➔</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl bg-white/80 dark:bg-slate-950/80 p-3 border border-slate-200/80 dark:border-slate-800 space-y-1 sm:col-span-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Globe2 className="h-4 w-4 text-emerald-500" />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Cổng thu thập dữ liệu công khai (Public Form):
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                        summary.hasPublicForm
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {summary.hasPublicForm ? "Được kích hoạt" : "Không yêu cầu"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Button: Chốt */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                <Button
                  size="lg"
                  onClick={handleFinalBuild}
                  disabled={isBuildingApp}
                  className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-md shadow-emerald-500/20 text-sm sm:text-base py-5"
                >
                  {isBuildingApp ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Đang khởi tạo ứng dụng...
                    </>
                  ) : (
                    <>
                      <Rocket className="mr-2 h-5 w-5" />
                      🚀 Chốt & Khởi Tạo Ứng Dụng Ngay
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}
        </div>

        {/* Quick Reply Chips */}
        {quickReplies.length > 0 && !isLoading && !isBuildingApp && (
          <div className="px-4 py-2 bg-slate-50/70 dark:bg-slate-900/70 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 items-center">
            <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-amber-500" />{" "}
              {isOutOfScope ? "Gợi ý ứng dụng phù hợp:" : "Gợi ý nhanh:"}
            </span>
            {quickReplies.map((reply, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(reply)}
                className="text-xs bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 px-2.5 py-1 rounded-full transition-all shadow-2xs font-medium cursor-pointer"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* Input Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                summary
                  ? "Bạn có muốn chỉnh sửa thêm trường nào không? Hoặc bấm nút Chốt ở trên..."
                  : "Trả lời hoặc nêu thêm yêu cầu cho AI BA..."
              }
              disabled={isLoading || isBuildingApp}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button
              type="submit"
              size="sm"
              disabled={isLoading || !input.trim() || isBuildingApp}
              className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 px-4 py-2.5 h-auto rounded-xl font-medium"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

