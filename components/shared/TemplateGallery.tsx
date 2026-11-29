"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Columns3,
  Database,
  Eye,
  FileText,
  Layers,
  Loader2,
  Sparkles,
  Workflow,
} from "lucide-react";
import {
  createAppFromTemplateAction,
  generateAllMockDataAction,
} from "@/server/actions/aiActions";
import type { AppSpec, FieldSpec } from "@/lib/schemas/appSpecSchema";
import { APP_TEMPLATES, type AppTemplate } from "@/lib/templates/appTemplates";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function getFirstEntity(spec: unknown) {
  const parsed = spec as Partial<AppSpec>;
  return parsed.entities?.[0];
}

const THEME_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  blue: { bg: "bg-blue-50 dark:bg-blue-950/40", text: "text-blue-700 dark:text-blue-300", dot: "bg-blue-500" },
  emerald: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  violet: { bg: "bg-violet-50 dark:bg-violet-950/40", text: "text-violet-700 dark:text-violet-300", dot: "bg-violet-500" },
  amber: { bg: "bg-amber-50 dark:bg-amber-950/40", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  rose: { bg: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-300", dot: "bg-rose-500" },
};

function getFieldTypeBadge(type: string, component: string) {
  switch (type) {
    case "currency":
      return "Tiền tệ (VNĐ)";
    case "phone":
      return "Số điện thoại";
    case "date":
      return "Ngày tháng";
    case "number":
      return "Số";
    case "multiselect":
      return "Nhiều lựa chọn";
    case "rating":
      return "Đánh giá sao";
    case "file":
      return "File đính kèm";
    case "textarea":
      return "Văn bản dài";
    case "string":
      if (component === "Select") return "Menu chọn (Select)";
      if (component === "EmailInput") return "Email";
      return "Văn bản ngắn";
    default:
      return type;
  }
}

export const TemplateGallery: React.FC = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<AppTemplate | null>(null);
  const [previewTab, setPreviewTab] = useState<"fields" | "workflow" | "sample">("fields");
  const [message, setMessage] = useState<string | null>(null);

  const handleUseTemplate = (template: AppTemplate) => {
    setMessage(null);
    setActiveTemplate(template.id);

    startTransition(async () => {
      try {
        const result = await createAppFromTemplateAction(template.appSpec);
        if (!result.success || !result.app?.appId) {
          setMessage(result.error || "Không thể tạo ứng dụng từ mẫu này.");
          return;
        }

        // Sinh dữ liệu mẫu cho TOÀN BỘ bảng theo thứ tự topological
        // (cha trước → con sau, FK liên kết thực tế)
        const mockResult = await generateAllMockDataAction(
          result.app.appId,
          5
        );
        if (!mockResult.success) {
          // Vẫn chuyển trang ngay dù sinh data thất bại (app đã tạo thành công)
          console.warn("Template mock data warning:", mockResult.error);
        }

        // Đóng preview nếu đang mở
        setPreviewTemplate(null);
        router.push(`/app/${result.app.appId}`);
      } catch (error: unknown) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Không thể tạo ứng dụng từ mẫu này."
        );
      } finally {
        setActiveTemplate(null);
      }
    });
  };

  const previewEntity = previewTemplate ? getFirstEntity(previewTemplate.appSpec) : null;
  const previewFields: FieldSpec[] = previewEntity?.fields || [];
  const statusField = previewFields.find(
    (f) => f.component === "Select" && f.options && f.options.length > 0
  );
  const theme = previewTemplate?.appSpec?.theme || "blue";
  const themeConfig = THEME_COLORS[theme] || THEME_COLORS.blue;

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Bắt đầu nhanh
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Thư viện mẫu ứng dụng
          </h2>
        </div>
        <p className="max-w-md text-xs leading-5 text-slate-500 dark:text-slate-400">
          Chọn một mẫu để xem trước cấu trúc hoặc khởi tạo ngay lập tức không tốn token.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {APP_TEMPLATES.map((template) => {
          const isActive = activeTemplate === template.id;
          const entity = getFirstEntity(template.appSpec);
          const fieldsCount = entity?.fields?.length || 0;
          const templateTheme = template.appSpec?.theme || "blue";
          const themeStyle = THEME_COLORS[templateTheme] || THEME_COLORS.blue;

          return (
            <article
              key={template.id}
              className="group flex min-h-48 flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {template.name}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${themeStyle.bg} ${themeStyle.text}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${themeStyle.dot}`} />
                    {templateTheme}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-5 text-slate-500 line-clamp-2 dark:text-slate-400">
                  {template.description}
                </p>

                <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
                  <span className="flex items-center gap-1">
                    <Columns3 className="h-3 w-3" />
                    {fieldsCount} trường
                  </span>
                  <span className="flex items-center gap-1">
                    <Layers className="h-3 w-3" />
                    {entity?.displayName || "Dữ liệu"}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPreviewTemplate(template);
                    setPreviewTab("fields");
                  }}
                  className="flex-1 text-xs border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Eye className="h-3.5 w-3.5 mr-1" />
                  Xem trước
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleUseTemplate(template)}
                  disabled={isPending}
                  className="flex-1 bg-slate-900 text-xs text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  {isActive ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 mr-1" />
                  )}
                  {isActive ? "Đang tạo & sinh dữ liệu..." : "Dùng mẫu"}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal Xem trước Template (Preview Dialog) */}
      <Dialog
        open={!!previewTemplate}
        onOpenChange={(open) => {
          if (!open) setPreviewTemplate(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[88vh] flex flex-col p-0 overflow-hidden sm:rounded-xl">
          {previewTemplate && (
            <>
              {/* Header */}
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <DialogHeader className="text-left">
                  <div className="flex items-center gap-2">
                    <DialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {previewTemplate.name}
                    </DialogTitle>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${themeConfig.bg} ${themeConfig.text}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${themeConfig.dot}`} />
                      Theme {theme}
                    </span>
                  </div>
                  <DialogDescription className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {previewTemplate.description}
                  </DialogDescription>
                </DialogHeader>

                {/* Quick Stats Badges */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 border border-slate-200/80 shadow-xs dark:bg-slate-800 dark:border-slate-700">
                    <Database className="h-3 w-3 text-blue-500" />
                    <strong>{previewFields.length}</strong> trường dữ liệu
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 border border-slate-200/80 shadow-xs dark:bg-slate-800 dark:border-slate-700">
                    <Workflow className="h-3 w-3 text-emerald-500" />
                    Kanban: <strong>{statusField ? `${statusField.options?.length || 0} cột` : "Tùy biến"}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 border border-slate-200/80 shadow-xs dark:bg-slate-800 dark:border-slate-700">
                    <FileText className="h-3 w-3 text-violet-500" />
                    Public Form: <strong>Sẵn sàng</strong>
                  </span>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex border-b border-slate-200 px-5 text-xs font-medium dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewTab("fields")}
                  className={`border-b-2 py-2.5 px-3 transition-colors ${
                    previewTab === "fields"
                      ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  📋 Danh sách trường ({previewFields.length})
                </button>
                {statusField && (
                  <button
                    type="button"
                    onClick={() => setPreviewTab("workflow")}
                    className={`border-b-2 py-2.5 px-3 transition-colors ${
                      previewTab === "workflow"
                        ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    📌 Quy trình trạng thái (Kanban)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewTab("sample")}
                  className={`border-b-2 py-2.5 px-3 transition-colors ${
                    previewTab === "sample"
                      ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  💡 Prompt mẫu khởi tạo
                </button>
              </div>

              {/* Tab Contents (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-5 text-xs">
                {previewTab === "fields" && (
                  <div className="rounded-lg border border-slate-200/80 overflow-hidden dark:border-slate-800">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3">Tên trường (Nhãn)</th>
                          <th className="py-2.5 px-3">Kiểu dữ liệu</th>
                          <th className="py-2.5 px-3">Bắt buộc</th>
                          <th className="py-2.5 px-3">Hiển thị</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {previewFields.map((field) => (
                          <tr key={field.fieldName} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                            <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                              {field.label}
                              <span className="block text-[10px] font-mono text-slate-400 font-normal">
                                {field.fieldName}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                              <span className="inline-block rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800 font-medium">
                                {getFieldTypeBadge(field.dataType, field.component)}
                              </span>
                            </td>
                            <td className="py-2 px-3">
                              {field.required ? (
                                <span className="text-red-500 font-semibold text-[11px]">Bắt buộc</span>
                              ) : (
                                <span className="text-slate-400 text-[11px]">Tùy chọn</span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-500">
                              {field.displayInTable ? "Bảng & Form" : "Chỉ Form"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {previewTab === "workflow" && statusField && (
                  <div className="space-y-4">
                    <p className="text-slate-600 dark:text-slate-300">
                      Ứng dụng tự động dựng bảng Kanban kéo-thả theo trường <strong>{statusField.label}</strong> với các giai đoạn:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                      {statusField.options?.map((opt, idx) => (
                        <div
                          key={opt.value}
                          className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-850"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 text-[9px] dark:bg-slate-700">
                              {idx + 1}
                            </span>
                            Cột Kanban
                          </div>
                          <div className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">
                            {opt.label}
                          </div>
                          <div className="mt-0.5 text-[10px] font-mono text-slate-400">
                            val: {opt.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === "sample" && (
                  <div className="space-y-3">
                    <p className="text-slate-600 dark:text-slate-300">
                      Mẫu ứng dụng này được thiết kế dựa trên câu lệnh mô tả nghiệp vụ chuẩn:
                    </p>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 leading-relaxed">
                      &quot;{previewTemplate.prompt}&quot;
                    </div>
                    <p className="text-[11px] text-slate-500">
                      💡 Khi bạn chọn mẫu này, hệ thống sẽ tự động khởi tạo không gian quản trị và tự nạp 5 bản ghi mẫu tiếng Việt thực tế vào cơ sở dữ liệu.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer CTA */}
              <DialogFooter className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewTemplate(null)}
                  disabled={isPending}
                  className="text-xs"
                >
                  Đóng xem thử
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleUseTemplate(previewTemplate)}
                  disabled={isPending}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4"
                >
                  {activeTemplate === previewTemplate.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  {activeTemplate === previewTemplate.id
                    ? "Đang tạo & sinh dữ liệu toàn hệ thống..."
                    : "Sử dụng mẫu này ngay (0 token)"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {message && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
    </section>
  );
};
