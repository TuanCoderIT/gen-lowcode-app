import { redirect } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";

export async function requireHomeAccess() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const access = await getHomeAccess(userId);
  if (!access) redirect("/login");
  if (access.appDestination) redirect(access.appDestination);

  return { user: session.user, userId, isSuperAdmin: access.isSuperAdmin };
}

export async function getHomeAccess(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      platformRole: true,
      ownedApps: { select: { id: true }, take: 1 },
      memberships: { select: { appId: true }, take: 2 },
    },
  });

  if (!user) return null;

  const isSuperAdmin = user.platformRole === "SUPER_ADMIN";
  // Người dùng nền tảng chưa có ứng dụng hay lời mời vẫn cần tạo được ứng dụng đầu tiên.
  if (isSuperAdmin || user.ownedApps.length > 0 || user.memberships.length === 0) {
    return { isSuperAdmin, appDestination: null };
  }

  const appDestination = user.memberships.length === 1
    ? `/app/${encodeURIComponent(user.memberships[0].appId)}`
    : "/app";
  return { isSuperAdmin, appDestination };
}

export const APP_CREATION_FORBIDDEN = "Tài khoản của bạn chỉ có quyền sử dụng các ứng dụng được mời.";
