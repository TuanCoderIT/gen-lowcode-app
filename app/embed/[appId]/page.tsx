import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { DynamicDashboard } from "@/components/dynamic/DynamicDashboard";
import { DynamicTable, type TableRecord } from "@/components/dynamic/DynamicTable";
import { PublicFormGuard } from "@/components/dynamic/PublicFormGuard";
import { getPublicFields, isPublicFormEnabled, pickPublicEntity } from "@/lib/public-form/publicForm";
import { requireAppRole } from "@/server/security/rbac";
import { recordAccessScope } from "@/server/services/groupAccess";

interface PageProps {
  params: Promise<{ appId: string }>;
  searchParams: Promise<{ view?: string }>;
}

const themeClasses = {
  blue: "border-blue-200/80",
  emerald: "border-emerald-200/80",
  violet: "border-violet-200/80",
  amber: "border-amber-200/80",
  rose: "border-rose-200/80",
} as const;

export const dynamic = "force-dynamic";

export default async function EmbedPage({ params, searchParams }: PageProps) {
  const { appId } = await params;
  const { view = "dashboard" } = await searchParams;
  const appRecord = await prisma.appDefinition.findUnique({ where: { appId } });

  if (!appRecord) notFound();

  const appSpec = AppSpecSchema.parse(appRecord.spec);
  const entity = view === "form" ? pickPublicEntity(appSpec) : appSpec.entities[0];
  if (!entity) notFound();

  const actor = view === "form" ? null : await requireAppRole(appId, "VIEWER");
  if (actor && !actor.authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Dữ liệu được bảo vệ
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Bạn cần đăng nhập bằng tài khoản thành viên của ứng dụng để xem nội dung này.
          </p>
        </section>
      </main>
    );
  }

  const rawRecords = !actor ? [] : await prisma.appDataRecord.findMany({
    where: { appId, entityName: entity.entityName, ...await recordAccessScope(appSpec, appId, entity.entityName, actor, "read") },
    orderBy: { createdAt: "desc" },
  });
  const records: TableRecord[] = rawRecords.map((record) => ({
    id: record.id,
    ...(record.data as Record<string, unknown>),
  }));
  const themeBorder = themeClasses[appSpec.theme] || themeClasses.blue;

  if (view === "form") {
    const publicFields = getPublicFields(entity);
    if (publicFields.length === 0 || !isPublicFormEnabled(appSpec)) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
          <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Biểu mẫu chưa mở
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Chủ ứng dụng chưa bật field nào cho chế độ công khai.
            </p>
          </section>
        </main>
      );
    }
    return (
      <PublicFormGuard
        appId={appId}
        appName={appSpec.appName}
        description={appSpec.description}
        entityName={entity.entityName}
        entityDisplayName={entity.displayName || entity.entityName}
        fields={publicFields}
        booking={entity.booking}
        timezone={appSpec.locale.timezone}
        expiresAt={appSpec.publicForm?.expiresAt}
        thankYouMessage={appSpec.publicForm?.thankYouMessage}
        preventDuplicateField={appSpec.publicForm?.preventDuplicateField}
      />
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 dark:bg-slate-950 dark:text-slate-100">
      <section className={`mx-auto max-w-7xl rounded-2xl border bg-white p-4 shadow-sm sm:p-6 dark:bg-slate-900 ${themeBorder}`}>
        <div className="mb-5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            Chế độ nhúng
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {appSpec.appName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {entity.displayName || entity.entityName}
          </p>
        </div>

        {view === "table" ? (
          <DynamicTable
            appId={appId}
            locale={appSpec.locale}
            fields={entity.fields}
            data={records}
          />
        ) : (
          <DynamicDashboard
            fields={entity.fields}
            data={records}
            locale={appSpec.locale}
          />
        )}
      </section>
    </main>
  );
}
