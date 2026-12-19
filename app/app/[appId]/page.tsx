import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";
import { AppSpec } from "@/lib/schemas/appSpecSchema";
import { sanitizeAppSpecStructure } from "@/lib/relations/relationUtils";
import { AppClientView } from "@/components/dynamic/AppClientView";
import { getRecords } from "@/server/actions/runtimeActions";
import { getAppUserRole } from "@/server/security/rbac";
import { isMembershipTable } from "@/lib/security/groupAccess";
import { AlertTriangle, ArrowLeft } from "lucide-react";

// Refine AppSpec: tối đa 2 x 60s, chừa thời gian kiểm tra và lưu dữ liệu.
export const maxDuration = 180;

interface PageProps {
  params: Promise<{ appId: string }>;
}

export default async function DynamicAppPage({ params }: PageProps) {
  const { appId } = await params;

  let appRecord = null;
  let dbError: string | null = null;

  try {
    appRecord = await prisma.appDefinition.findUnique({
      where: { appId },
    });
  } catch (err: unknown) {
    dbError =
      err instanceof Error ? err.message : "Không thể kết nối cơ sở dữ liệu";
  }

  if (dbError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm dark:border-amber-900 dark:bg-slate-900">
          <div className="mx-auto h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Không thể kết nối Cơ sở dữ liệu
          </h2>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Hệ thống không thể kết nối tới máy chủ PostgreSQL để tải ứng dụng{" "}
            <code className="font-mono font-semibold">{appId}</code>. Vui lòng kiểm tra lại dịch vụ PostgreSQL hoặc chuỗi <code>DATABASE_URL</code> trong file <code>.env</code>.
          </p>
          <div className="pt-2">
            <Link
              href="/app"
              className="inline-flex items-center text-xs font-semibold text-blue-600 hover:underline"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Ứng dụng của bạn
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!appRecord) {
    notFound();
  }

  const appSpec = sanitizeAppSpecStructure(appRecord.spec as unknown as AppSpec);

  const session = await auth();
  const userAppRole = session?.user?.id ? await getAppUserRole(appId) : null;

  if (!userAppRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Không có quyền truy cập
          </h2>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Bạn chưa là thành viên của ứng dụng này. Hãy liên hệ chủ ứng dụng để được mời.
          </p>
          <Link href="/app" className="inline-flex items-center text-xs font-semibold text-blue-600 hover:underline">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Ứng dụng của bạn
          </Link>
        </div>
      </div>
    );
  }

  const firstEntity = appSpec.entities.find((entity) => !entity.entityName.startsWith("__") &&
    (userAppRole === "OWNER" || userAppRole === "ADMIN" || !isMembershipTable(appSpec, entity.entityName)));
  const initialRecords = firstEntity ? (await getRecords(appId, firstEntity.entityName)).data ?? [] : [];

  return (
    <AppClientView
      appId={appId}
      appSpec={appSpec}
      initialRecords={initialRecords}
      currentUser={session?.user}
      appRole={userAppRole}
      isAppOwner={appRecord.ownerId === session?.user?.id}
    />
  );
}
