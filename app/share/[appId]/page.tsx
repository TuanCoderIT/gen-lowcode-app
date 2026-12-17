import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { PublicFormGuard } from "@/components/dynamic/PublicFormGuard";
import { getPublicFields, isPublicFormEnabled, pickPublicEntity } from "@/lib/public-form/publicForm";

interface PageProps {
  params: Promise<{ appId: string }>;
}

export const dynamic = "force-dynamic";

export default async function PublicFormPage({ params }: PageProps) {
  const { appId } = await params;
  const appRecord = await prisma.appDefinition.findUnique({
    where: { appId },
  });

  if (!appRecord) {
    notFound();
  }

  const appSpec = AppSpecSchema.parse(appRecord.spec);
  const publicForm = appSpec.publicForm;
  if (publicForm?.expiresAt) {
    const expiresAt = new Date(publicForm.expiresAt);
    if (!Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() <= Date.now()) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
            <h1 className="text-lg font-semibold text-slate-950">
              Link biểu mẫu đã hết hạn
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Vui lòng liên hệ chủ ứng dụng để nhận đường dẫn mới.
            </p>
          </section>
        </main>
      );
    }
  }
  const entity = pickPublicEntity(appSpec);

  if (!entity) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-950">
            Biểu mẫu chưa sẵn sàng
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Ứng dụng này chưa có entity để nhận dữ liệu.
          </p>
        </section>
      </main>
    );
  }

  const publicFields = getPublicFields(entity);

  if (publicFields.length === 0 || !isPublicFormEnabled(appSpec)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-950">
            Biểu mẫu chưa mở
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Chủ ứng dụng chưa bật biểu mẫu công khai.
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
      expiresAt={publicForm?.expiresAt}
      thankYouMessage={publicForm?.thankYouMessage}
      preventDuplicateField={publicForm?.preventDuplicateField}
    />
  );
}
