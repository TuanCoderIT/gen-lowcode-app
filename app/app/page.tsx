import Link from "next/link";
import { redirect } from "next/navigation";
import { UserProfileMenu } from "@/components/dynamic/UserProfileMenu";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";

export const dynamic = "force-dynamic";

export default async function AppDirectoryPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login?callbackUrl=%2Fapp");

  const apps = await prisma.appDefinition.findMany({
    where: { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
    select: { appId: true, appName: true, description: true },
    orderBy: [{ appName: "asc" }, { appId: "asc" }],
  });

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Ứng dụng của bạn</h1>
        <UserProfileMenu user={session.user} />
      </header>
      {apps.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {apps.map((app) => (
            <li key={app.appId}>
              <Link
                href={`/app/${encodeURIComponent(app.appId)}`}
                className="block h-full rounded-xl border bg-card p-4 text-card-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="block font-semibold">{app.appName}</span>
                {app.description && (
                  <p className="mt-1 text-sm text-muted-foreground">{app.description}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Bạn chưa có ứng dụng nào để mở.</p>
      )}
    </main>
  );
}
