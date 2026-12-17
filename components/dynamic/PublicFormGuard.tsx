"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Send, ShieldCheck } from "lucide-react";
import { submitPublicRecordAction } from "@/server/actions/runtimeActions";
import { DynamicForm } from "@/components/dynamic/DynamicForm";
import { BookingConfig, FieldSpec } from "@/lib/schemas/appSpecSchema";

interface PublicFormGuardProps {
  appId: string;
  appName: string;
  description?: string | null;
  entityName: string;
  entityDisplayName: string;
  fields: FieldSpec[];
  booking?: BookingConfig;
  timezone?: string;
  expiresAt?: string;
  thankYouMessage?: string;
  preventDuplicateField?: string;
}

export const PublicFormGuard: React.FC<PublicFormGuardProps> = ({
  appId,
  appName,
  description,
  entityName,
  entityDisplayName,
  fields,
  booking,
  timezone,
  expiresAt,
  thankYouMessage,
}) => {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [slotRevision, setSlotRevision] = useState(0);
  const [mountedAt] = useState<number>(() => Date.now());

  const handleSubmit = async (data: Record<string, unknown>) => {
    setError(null);
    setIsSubmitting(true);

    try {
      if (expiresAt) {
        const expiry = new Date(expiresAt);
        if (!Number.isNaN(expiry.getTime()) && expiry.getTime() <= Date.now()) {
          setError("Link biểu mẫu đã hết hạn nhận phản hồi.");
          return;
        }
      }

      // Gọi Server Action an toàn với honeypot và rate limit chống bot
      const result = await submitPublicRecordAction(appId, entityName, data, {
        honeypotValue: honeypot,
        clientMountedAt: mountedAt,
      });

      if (!result.success) {
        setError(result.error || "Không thể gửi biểu mẫu. Vui lòng thử lại.");
        if (booking?.publicSlots && /khung giờ|tài nguyên|lịch vừa/i.test(result.error ?? "")) {
          setSlotRevision((value) => value + 1);
        }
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
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:py-16">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Trang chủ
        </Link>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-7 space-y-2 border-b border-slate-100 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Biểu mẫu công khai
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {appName}
            </h1>
            <p className="text-sm leading-6 text-slate-500">
              {description ||
                `Vui lòng điền thông tin ${entityDisplayName.toLowerCase()} bên dưới.`}
            </p>
          </div>

          {submitted ? (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-emerald-950">
                  {booking ? "Đã đặt lịch thành công" : "Đã gửi thông tin thành công"}
                </h2>
                <p className="text-sm text-emerald-800">
                  {thankYouMessage || "Cảm ơn bạn đã hoàn thành biểu mẫu."}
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
              {/* Trường Honeypot vô hình đối với người dùng thật, bẫy các bot tự động điền form */}
              <div aria-hidden="true" className="absolute -left-[9999px] -top-[9999px] h-0 w-0 opacity-0 pointer-events-none">
                <label htmlFor="_hp_company_title">Do not fill this</label>
                <input
                  id="_hp_company_title"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <DynamicForm
                appId={appId}
                fields={fields}
                booking={booking}
                publicBooking={booking?.publicSlots ? { entityName, revision: slotRevision } : undefined}
                timezone={timezone}
                onSubmit={handleSubmit}
                submitText={booking ? "Đặt lịch" : "Gửi biểu mẫu"}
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

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p className="flex items-center gap-1.5">
            <Send className="h-3.5 w-3.5" />
            Thông tin được lưu an toàn vào hệ thống quản lý.
          </p>
          <p className="flex items-center gap-1 text-[11px] text-slate-400/80">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Bảo vệ chống bot tự động & Spam flood
          </p>
        </div>
      </div>
    </main>
  );
};
