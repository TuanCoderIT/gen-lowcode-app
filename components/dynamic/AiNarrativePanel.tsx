"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Lightbulb, Loader2, Sparkles, TrendingUp } from "lucide-react";
import { generateNarrativeInsightAction, InsightAggregates } from "@/server/actions/insightActions";
import { Button } from "@/components/ui/button";
import type { NarrativeInsight } from "@/lib/schemas/appSpecSchema";

interface AiNarrativePanelProps {
  appId: string;
  appName: string;
  aggregates: InsightAggregates;
}

const insightSections: Array<{
  key: keyof Pick<NarrativeInsight, "trends" | "anomalies" | "recommendations">;
  title: string;
  icon: React.ElementType;
  empty: string;
}> = [
  {
    key: "trends",
    title: "Xu hướng nổi bật",
    icon: TrendingUp,
    empty: "Chưa nhận diện được xu hướng rõ ràng.",
  },
  {
    key: "anomalies",
    title: "Điểm cần lưu ý",
    icon: AlertCircle,
    empty: "Chưa phát hiện điểm bất thường đáng chú ý.",
  },
  {
    key: "recommendations",
    title: "Gợi ý hành động",
    icon: Lightbulb,
    empty: "Chưa có gợi ý hành động cụ thể.",
  },
];

export const AiNarrativePanel: React.FC<AiNarrativePanelProps> = ({
  appId,
  appName,
  aggregates,
}) => {
  const [insight, setInsight] = useState<NarrativeInsight | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleAnalyze = async () => {
    setError(null);
    setIsPending(true);

    try {
      const result = await generateNarrativeInsightAction(appId, appName, aggregates);
      if (result.success && result.insight) {
        setInsight(result.insight);
      } else {
        setError(result.error || "Không thể phân tích xu hướng lúc này");
      }
    } catch {
      setError("Không thể phân tích xu hướng lúc này");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Nhận xét dữ liệu bằng AI
            </h2>
          </div>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Phân tích số liệu tổng hợp khi bạn chủ động yêu cầu.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAnalyze}
          disabled={isPending}
          className="border-slate-200/80 shadow-none dark:border-slate-700"
        >
          {isPending ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          )}
          {isPending ? "Đang phân tích..." : "✨ Phân tích xu hướng với AI"}
        </Button>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {insight ? (
        <div className="mt-5 space-y-5 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
              {insight.summary}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {insightSections.map(({ key, title, icon: Icon, empty }) => {
              const items = insight[key];
              return (
                <div key={key}>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Icon className="h-3.5 w-3.5 text-slate-500" />
                    {title}
                  </div>
                  {items.length > 0 ? (
                    <ul className="space-y-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                      {items.map((item, index) => (
                        <li key={`${key}-${index}`} className="flex gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs leading-5 text-slate-400">{empty}</p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Nhận xét được tạo từ các số liệu tổng hợp hiện tại.
          </p>
        </div>
      ) : (
        <div className="mt-5 rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Nhấn nút để nhận phân tích xu hướng cho {appName}.
        </div>
      )}
    </section>
  );
};
