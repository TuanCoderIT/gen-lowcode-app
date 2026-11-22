"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Send } from "lucide-react";
import { createRecord } from "@/actions/runtimeActions";
import { DynamicForm } from "@/components/dynamic/DynamicForm";
import { FieldSpec } from "@/lib/schemas/appSpecSchema";

interface PublicFormClientProps {
  appId: string;
  appName: string;
  description?: string | null;
  entityName: string;
  entityDisplayName: string;
  fields: FieldSpec[];
}

export const PublicFormClient: React.FC<PublicFormClientProps> = ({
  appId,
  appName,
  description,
  entityName,
  entityDisplayName,
  fields,
}) => {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (data: Record<string, unknown>) => {
    setError(null);
    setIsSubmitting(true);

    try {
      const result = await createRecord(appId, entityName, data);
      if (!result.success) {
        setError(result.error || "Không thể gửi biểu mẫu. Vui lòng thử lại.");
        return;
      }

      setSubmitted(true);
    } catch {
      setError("Không thể gửi biểu mẫu. Vui lòng thử lại sau.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-3 sm:px-4 py-6 sm:py-16 text-slate-900">
      <div className="mx-auto w-full max-w-2xl space-y-4 sm:space-y-5">
        <Link
          href="/"
          className="inline-flex items-center text-xs sm:text-sm text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5 sm:h-4 sm:w-4" />
          Trang chủ
        </Link>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-8 shadow-sm">
          <div className="mb-5 sm:mb-7 space-y-1.5 sm:space-y-2 border-b border-slate-100 pb-4 sm:pb-6">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Biểu mẫu công khai
            </p>
            <h1 className="text-xl sm:text-3xl font-semibold tracking-tight text-slate-950">
              {appName}
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-500">
              {description ||
                `Vui lòng điền thông tin ${entityDisplayName.toLowerCase()} bên dưới.`}
            </p>
          </div>

          {submitted ? (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-emerald-950">
                  Đã gửi thông tin thành công
                </h2>
                <p className="text-sm text-emerald-800">
                  Cảm ơn bạn đã hoàn thành biểu mẫu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-sm font-medium text-emerald-700 underline underline-offset-4 hover:text-emerald-900"
              >
                Gửi thêm thông tin
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <DynamicForm
                fields={fields}
                onSubmit={handleSubmit}
                submitText="Gửi biểu mẫu"
                loading={isSubmitting}
              />
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}
            </div>
          )}
        </section>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <Send className="h-3.5 w-3.5" />
          Thông tin được lưu an toàn vào hệ thống quản lý.
        </p>
      </div>
    </main>
  );
};
