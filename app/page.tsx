import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";
import { AppSpec } from "@/lib/schemas/appSpecSchema";
import { LandingPromptForm } from "@/components/dynamic/LandingPromptForm";
import { TemplateGallery } from "@/components/shared/TemplateGallery";
import { UserProfileMenu } from "@/components/dynamic/UserProfileMenu";
import { createDemoScenarioFormAction } from "@/server/actions/scenarioActions";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Database,
  Layers,
  Sparkles,
  Zap,
} from "lucide-react";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await auth();

  let existingApps: Array<{
    id: string;
    appId: string;
    appName: string;
    description: string | null;
    spec: unknown;
    createdAt: Date;
    updatedAt: Date;
  }> = [];
  let dbError: string | null = null;

  try {
    existingApps = await prisma.appDefinition.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
    });
  } catch (error: unknown) {
    dbError =
      error instanceof Error ? error.message : "Không thể kết nối cơ sở dữ liệu";
  }

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight">GenLCDP</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Nền tảng low-code tạo sinh
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-4 text-xs font-medium text-slate-500 sm:flex dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                Next.js 15
              </span>
              <span className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-slate-500" />
                PostgreSQL JSONB
              </span>
            </div>

            <UserProfileMenu user={session?.user} />
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-4xl px-4 pb-14 pt-16 text-center sm:px-6 sm:pt-20">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            Tạo ứng dụng quản trị từ một mô tả tự nhiên
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            Từ ý tưởng đến ứng dụng
            <span className="block text-blue-600 dark:text-blue-400">
              trong vài giây
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">
            Mô tả dữ liệu và quy trình bạn cần. GenLCDP sẽ tạo schema, form,
            bảng và các thao tác CRUD type-safe để bạn bắt đầu ngay.
          </p>

          {dbError && (
            <div className="mx-auto mt-8 max-w-3xl rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-900 shadow-sm dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                Chưa kết nối được cơ sở dữ liệu PostgreSQL
              </div>
              <p className="mt-2 text-xs leading-5 text-amber-800/90 dark:text-amber-200/90">
                Kiểm tra `DATABASE_URL`, khởi động PostgreSQL rồi chạy
                <code className="mx-1 rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900/60">
                  pnpm prisma db push
                </code>
                để đồng bộ schema.
              </p>
            </div>
          )}

          <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <LandingPromptForm />
          </div>
        </section>

        <section className="border-t border-slate-200/80 bg-slate-50/50 py-12 dark:border-slate-800 dark:bg-slate-950/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <TemplateGallery />
          </div>
        </section>

        <section className="border-t border-slate-200/80 bg-white py-12 dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Kịch bản trình diễn
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Tạo trọn bộ Demo trong một lần bấm
              </h2>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                AI sẽ tạo schema, workflow, theme, public form, dữ liệu mẫu và mở thẳng ứng dụng hoàn chỉnh.
              </p>
              <form action={createDemoScenarioFormAction} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  name="prompt"
                  required
                  placeholder="Ví dụ: Quản lý đơn hàng cho cửa hàng nội thất"
                  className="h-10 min-w-0 flex-1 rounded-md border border-slate-200/80 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="h-10 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  ⚡ Tạo trọn bộ Demo 1-Click
                </button>
              </form>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200/80 bg-white/70 py-12 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  Không gian làm việc
                </p>
                <h2 className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight">
                  <Layers className="h-5 w-5 text-blue-600" />
                  Ứng dụng đã khởi tạo
                  <span className="text-slate-400">({existingApps.length})</span>
                </h2>
              </div>
              <p className="max-w-md text-xs leading-5 text-slate-500 dark:text-slate-400">
                Mỗi ứng dụng được lưu bằng metadata và dữ liệu JSONB, sẵn sàng
                cho việc mở rộng view trong cùng một workspace.
              </p>
            </div>

            {existingApps.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {existingApps.map((app) => {
                  const spec = app.spec as unknown as AppSpec;
                  const entityCount = spec?.entities?.length || 0;
                  const fieldCount =
                    spec?.entities?.reduce(
                      (acc, entity) => acc + (entity.fields?.length || 0),
                      0
                    ) || 0;

                  return (
                    <Link
                      key={app.id}
                      href={`/app/${app.appId}`}
                      className="group flex min-h-52 flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                              <Layers className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                                {app.appName}
                              </h3>
                              <p className="truncate font-mono text-[11px] text-slate-400">
                                {app.appId}
                              </p>
                            </div>
                          </div>
                        </div>
                        <p className="mt-4 line-clamp-2 min-h-10 text-xs leading-5 text-slate-600 dark:text-slate-300">
                          {app.description ||
                            "Ứng dụng quản trị dữ liệu được tạo bởi GenLCDP AI."}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <span className="rounded-md bg-slate-100 px-2 py-1 font-medium dark:bg-slate-800">
                          {entityCount} bảng
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-1 font-medium dark:bg-slate-800">
                          {fieldCount} trường
                        </span>
                        <span className="ml-auto inline-flex items-center gap-1 text-slate-400">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(app.createdAt), "dd/MM/yyyy")}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-blue-600 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold">
                  {dbError
                    ? "Chưa thể tải danh sách ứng dụng"
                    : "Chưa có ứng dụng nào được tạo"}
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-500 dark:text-slate-400">
                  {dbError
                    ? "Kết nối PostgreSQL để xem các ứng dụng đã lưu."
                    : "Nhập mô tả ở phía trên để tạo ứng dụng đầu tiên."}
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-7 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-950">
        GenLCDP · Generative Low-code Development Platform · Next.js 15 & PostgreSQL
      </footer>
    </div>
  );
}
