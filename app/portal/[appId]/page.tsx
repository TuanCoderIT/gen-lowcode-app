import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { getAppRoleLabel } from "@/lib/security/roleLabels";
import { PortalAuthForm } from "@/components/dynamic/PortalAuthForm";

interface PortalPageProps {
  params: Promise<{ appId: string }>;
}

export const dynamic = "force-dynamic";

export default async function EndUserPortalPage({ params }: PortalPageProps) {
  const { appId } = await params;
  const appRecord = await prisma.appDefinition.findUnique({
    where: { appId },
    select: { appId: true, appName: true, spec: true },
  });

  if (!appRecord) {
    notFound();
  }

  const parsed = AppSpecSchema.safeParse(appRecord.spec);
  if (!parsed.success) {
    notFound();
  }

  const appSpec = parsed.data;
  const portal = appSpec.endUserPortal;

  if (!portal?.enabled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
            Cổng tự đăng ký chưa mở
          </h1>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Quản trị viên của ứng dụng <strong>{appSpec.appName}</strong> chưa bật cổng tự đăng ký cho người dùng cuối.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
            >
              Đăng nhập hệ thống
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const defaultRoleLabel = getAppRoleLabel(
    portal.defaultRole ?? "VIEWER",
    appSpec.permissions?.roleAliases
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <PortalAuthForm
        appId={appSpec.appId}
        appName={appSpec.appName}
        welcomeTitle={portal.welcomeTitle}
        welcomeDescription={portal.welcomeDescription}
        defaultRoleLabel={defaultRoleLabel}
        requiresInviteCode={Boolean(portal.inviteCode?.trim())}
        allowedEmailDomains={portal.allowedEmailDomains ?? []}
      />
    </main>
  );
}

