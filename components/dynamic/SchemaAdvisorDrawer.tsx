"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  Lightbulb,
  Loader2,
  Sparkles,
} from "lucide-react";
import { generateSchemaAdviceAction } from "@/server/actions/advisorActions";
import { AppSpec, SchemaAdviceItem } from "@/lib/schemas/appSpecSchema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface SchemaAdvisorDrawerProps {
  appSpec: AppSpec;
  onApply: (instructionPrompt: string) => void;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const suggestionTypeLabels: Record<SchemaAdviceItem["suggestionType"], string> = {
  label: "Nhãn hiển thị",
  validation: "Quy tắc kiểm tra",
  field: "Field mới",
  display: "Hiển thị",
  layout: "Bố cục",
};

export const SchemaAdvisorDrawer: React.FC<SchemaAdvisorDrawerProps> = ({
  appSpec,
  onApply,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = setControlledOpen || setInternalOpen;
  const [suggestions, setSuggestions] = useState<SchemaAdviceItem[]>([]);
  const [appliedIndex, setAppliedIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleAnalyze = async () => {
    setError(null);
    setSuggestions([]);
    setAppliedIndex(null);
    setIsPending(true);

    try {
      const result = await generateSchemaAdviceAction(appSpec);
      if (result.success) {
        setSuggestions(result.suggestions || []);
      } else {
        setError(result.error || "Không thể tạo đề xuất schema lúc này");
      }
    } catch {
      setError("Không thể tạo đề xuất schema lúc này");
    } finally {
      setIsPending(false);
    }
  };

  const handleApply = (suggestion: SchemaAdviceItem, index: number) => {
    onApply(suggestion.instructionPrompt);
    setAppliedIndex(index);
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
              💡 Cố vấn Schema
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Sparkles className="h-4 w-4 text-slate-500" />
            Cố vấn cải tiến Schema
          </DialogTitle>
          <DialogDescription>
            AI phân tích metadata hiện tại và đề xuất thay đổi an toàn, không đụng vào dữ liệu đã lưu.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            type="button"
            onClick={handleAnalyze}
            disabled={isPending}
            className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isPending ? "Đang phân tích..." : "Phân tích Schema"}
          </Button>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {suggestions.length === 0 && !error && !isPending && (
            <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Nhấn nút để nhận các đề xuất cải tiến cho ứng dụng.
            </div>
          )}

          <div className="space-y-3">
            {suggestions.map((suggestion, index) => {
              const isApplied = appliedIndex === index;
              return (
                <article
                  key={`${suggestion.targetFieldName}-${suggestion.title}-${index}`}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {suggestionTypeLabels[suggestion.suggestionType]}
                      </span>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {suggestion.title}
                      </h3>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isApplied}
                      onClick={() => handleApply(suggestion, index)}
                      className="shrink-0 border-slate-200/80 bg-white text-xs shadow-none dark:border-slate-700 dark:bg-slate-900"
                    >
                      {isApplied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : null}
                      {isApplied ? "Đã áp dụng" : "Áp dụng đề xuất"}
                    </Button>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
                    {suggestion.reason}
                  </p>
                  {suggestion.targetFieldName && (
                    <p className="mt-2 font-mono text-[11px] text-slate-400">
                      Trường: {suggestion.targetFieldName}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
