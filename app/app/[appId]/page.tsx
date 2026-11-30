import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";
import { AppSpec } from "@/lib/schemas/appSpecSchema";
import { sanitizeAppSpecStructure } from "@/lib/relations/relationUtils";
import { AppClientView } from "@/components/dynamic/AppClientView";
import { RecordItem } from "@/server/actions/runtimeActions";
import { AlertTriangle, ArrowLeft } from "lucide-react";

// Server Action AI (refine, copilot, sinh dữ liệu mẫu, tư vấn) có thể chạy tới ~60s chờ Gemini.
export const maxDuration = 90;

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
              href="/"
              className="inline-flex items-center text-xs font-semibold text-blue-600 hover:underline"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Quay lại Trang chủ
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
  const firstEntity = appSpec.entities[0];

  const session = await auth();
  let userAppRole: "OWNER" | "ADMIN" | "EDITOR" | "VIEWER" | null = null;

  if (session?.user?.id) {
    const platformRole = (session.user as { platformRole?: string }).platformRole;
    if (platformRole === "SUPER_ADMIN" || appRecord.ownerId === session.user.id) {
      userAppRole = "OWNER";
    } else {
      const membership = await prisma.appMember.findUnique({
        where: {
          app_user_unique: {
            appId,
            userId: session.user.id,
          },
        },
      });
      if (membership) {
        userAppRole = membership.role;
      }
    }
  }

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
          <Link href="/" className="inline-flex items-center text-xs font-semibold text-blue-600 hover:underline">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Quay lại Trang chủ
          </Link>
        </div>
      </div>
    );
  }

  let initialRecords: RecordItem[] = [];
  if (firstEntity) {
    try {
      const rawRecords = await prisma.appDataRecord.findMany({
        where: {
          appId,
          entityName: firstEntity.entityName,
        },
        orderBy: { createdAt: "desc" },
      });

      initialRecords = rawRecords.map((r) => ({
        id: r.id,
        appId: r.appId,
        entityName: r.entityName,
        data: (r.data as Record<string, unknown>) || {},
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));
    } catch {
      initialRecords = [];
    }
  }

  return (
    <AppClientView
      appId={appId}
      appSpec={appSpec}
      initialRecords={initialRecords}
      currentUser={session?.user}
      appRole={userAppRole}
    />
  );
}
