"use client";

import React, { useState } from "react";
import { Check, LayoutList, Lightbulb, Loader2, Sparkles } from "lucide-react";
import { generateFormUxAdviceAction } from "@/server/actions/uxAdvisorActions";
import type { AppSpec, FormUxAdvice } from "@/lib/schemas/appSpecSchema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface FormUxAdvisorModalProps {
  appSpec: AppSpec;
  onApply: (instructionPrompt: string) => void;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function buildInstructionPrompt(advice: FormUxAdvice) {
  return `Tối ưu UX của biểu mẫu theo đề xuất sau. Giữ nguyên tuyệt đối toàn bộ fieldName hiện có, chỉ cập nhật thứ tự, nhóm field, label, placeholder và validation.

${JSON.stringify(advice, null, 2)}`;
}

export const FormUxAdvisorModal: React.FC<FormUxAdvisorModalProps> = ({
  appSpec,
  onApply,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = setControlledOpen || setInternalOpen;
  const [advice, setAdvice] = useState<FormUxAdvice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [applied, setApplied] = useState(false);

  const handleAnalyze = async () => {
    setError(null);
    setAdvice(null);
    setApplied(false);
    setIsPending(true);

    try {
      const result = await generateFormUxAdviceAction(appSpec);
      if (!result.success || !result.advice) {
        setError(result.error || "Không thể phân tích UX biểu mẫu lúc này");
        return;
      }
      setAdvice(result.advice);
    } catch {
      setError("Không thể phân tích UX biểu mẫu lúc này");
    } finally {
      setIsPending(false);
    }
  };

  const handleApply = () => {
    if (!advice) return;
    onApply(buildInstructionPrompt(advice));
    setApplied(true);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        <DialogTrigger asChild>
          {trigger || (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-slate-200/80 text-xs shadow-none dark:border-slate-700"
            >
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              🪄 Tối ưu UX Form
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Sparkles className="h-4 w-4 text-slate-500" />
            Cố vấn UX biểu mẫu
          </DialogTitle>
          <DialogDescription>
            AI đề xuất cách nhóm và sắp xếp form, vẫn giữ nguyên fieldName hiện có.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            type="button"
            onClick={handleAnalyze}
            disabled={isPending}
            className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isPending ? "Đang phân tích..." : "Phân tích UX Form"}
          </Button>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {error}
            </p>
          )}

          {advice && (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <LayoutList className="h-3.5 w-3.5" />
                  Thứ tự field đề xuất
                </div>
                <p className="mt-2 font-mono text-[11px] leading-5 text-slate-500">
                  {advice.fieldOrder.join(" → ") || "Giữ nguyên thứ tự hiện tại"}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {advice.sections.map((section) => (
                  <section
                    key={section.title}
                    className="rounded-lg border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {section.title}
                    </h3>
                    {section.description && (
                      <p className="mt-1 text-xs text-slate-500">{section.description}</p>
                    )}
                    <p className="mt-2 font-mono text-[11px] text-slate-400">
                      {section.fieldNames.join(", ")}
                    </p>
                  </section>
                ))}
              </div>

              <div className="space-y-2">
                {advice.fieldUpdates.map((update) => (
                  <div
                    key={update.fieldName}
                    className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <p className="font-mono text-[11px] text-slate-400">
                      {update.fieldName}
                    </p>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                      {update.label || "Giữ nhãn hiện tại"}
                      {update.placeholder ? ` · ${update.placeholder}` : ""}
                    </p>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                onClick={handleApply}
                disabled={applied}
                className="w-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                {applied ? <Check className="h-4 w-4" /> : null}
                {applied ? "Đã gửi yêu cầu tối ưu" : "Áp dụng tối ưu"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
