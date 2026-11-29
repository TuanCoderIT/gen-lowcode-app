import { auth } from "@/server/security/auth";
import { prisma } from "@/server/db/prisma";
import type { AppRole } from "@prisma/client";

const ROLE_HIERARCHY: Record<AppRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  EDITOR: 2,
  VIEWER: 1,
};

export interface AuthCheckResult {
  authorized: boolean;
  role?: AppRole;
  userId?: string;
  userName?: string;
  error?: string;
}

/**
 * Lấy vai trò của người dùng hiện tại đối với một ứng dụng cụ thể.
 * Ưu tiên:
 * 1. Super Admin của hệ sinh thái -> luôn có quyền OWNER.
 * 2. Chủ sở hữu của App (app.ownerId === user.id) -> OWNER.
 * 3. Thành viên được mời trong bảng app_members -> trả về vai trò đã gán.
 * 4. Không có quan hệ -> null.
 */
export async function getAppUserRole(appId: string): Promise<AppRole | null> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return null;
    }

    const platformRole = (session.user as { platformRole?: string }).platformRole;
    if (platformRole === "SUPER_ADMIN") {
      return "OWNER";
    }

    const app = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { ownerId: true },
    });

    if (!app) {
      return null;
    }

    if (app.ownerId === session.user.id) {
      return "OWNER";
    }

    const membership = await prisma.appMember.findUnique({
      where: {
        app_user_unique: {
          appId,
          userId: session.user.id,
        },
      },
    });

    return membership ? membership.role : null;
  } catch (error) {
    console.error("getAppUserRole error:", error);
    return null;
  }
}

/**
 * Kiểm tra xem người dùng hiện tại có đạt vai trò tối thiểu để thực hiện thao tác hay không.
 */
export async function requireAppRole(
  appId: string,
  minimumRole: AppRole
): Promise<AuthCheckResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      authorized: false,
      error: "Yêu cầu đăng nhập để thực hiện thao tác này.",
    };
  }

  const role = await getAppUserRole(appId);
  if (!role) {
    return {
      authorized: false,
      error: "Bạn không phải thành viên của ứng dụng này và không có quyền truy cập.",
    };
  }

  const userWeight = ROLE_HIERARCHY[role];
  const requiredWeight = ROLE_HIERARCHY[minimumRole];

  if (userWeight < requiredWeight) {
    return {
      authorized: false,
      role,
      error: `Thao tác yêu cầu tối thiểu vai trò ${minimumRole}, vai trò hiện tại của bạn là ${role}.`,
    };
  }

  return {
    authorized: true,
    role,
    userId: session.user.id,
    userName: session.user.name || session.user.email || "User",
  };
}

/**
 * Ràng buộc nghiêm ngặt chỉ dành riêng cho SUPER_ADMIN.
 * Ném ngoại lệ ngay lập tức nếu chưa đăng nhập hoặc không phải Quản trị viên hệ thống.
 */
export async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Yêu cầu đăng nhập để truy cập khu vực quản trị.");
  }

  const platformRole = (session.user as { platformRole?: string })?.platformRole;
  if (platformRole !== "SUPER_ADMIN") {
    throw new Error("Từ chối truy cập: Chỉ Quản trị viên Hệ thống (SUPER_ADMIN) mới có quyền.");
  }

  return session.user;
}


