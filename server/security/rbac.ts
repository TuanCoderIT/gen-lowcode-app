import { auth } from "@/server/security/auth";
import { prisma } from "@/server/db/prisma";
import type { AppRole } from "@prisma/client";

const ROLE_HIERARCHY: Record<AppRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  EDITOR: 2,
  VIEWER: 1,
};

const LOGIN_REQUIRED_ERROR = "Yêu cầu đăng nhập để thực hiện thao tác này.";

export interface AuthCheckResult {
  authorized: boolean;
  role?: AppRole;
  userId?: string;
  userName?: string;
  error?: string;
}

type VerifiedUser = {
  id: string;
  name: string | null;
  email: string;
  platformRole: string;
};

/**
 * Lấy người dùng của phiên hiện tại và đọc lại quyền hệ thống từ cơ sở dữ liệu.
 * JWT sống tới 30 ngày nên không dùng `platformRole` trong token để cấp quyền:
 * người bị xóa tài khoản hoặc bị hạ quyền SUPER_ADMIN mất quyền ngay lập tức.
 */
async function getVerifiedUser(): Promise<VerifiedUser | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, platformRole: true },
  });
}

async function resolveAppRole(appId: string, user: VerifiedUser): Promise<AppRole | null> {
  if (user.platformRole === "SUPER_ADMIN") {
    return "OWNER";
  }

  const app = await prisma.appDefinition.findUnique({
    where: { appId },
    select: { ownerId: true },
  });
  if (!app) {
    return null;
  }
  if (app.ownerId === user.id) {
    return "OWNER";
  }

  const membership = await prisma.appMember.findUnique({
    where: {
      app_user_unique: {
        appId,
        userId: user.id,
      },
    },
  });
  return membership ? membership.role : null;
}

/**
 * Lấy vai trò của người dùng hiện tại đối với một ứng dụng cụ thể.
 * Ưu tiên:
 * 1. Super Admin của hệ sinh thái -> luôn có quyền OWNER.
 * 2. Chủ sở hữu của App (app.ownerId === user.id) -> OWNER.
 * 3. Thành viên được mời trong bảng app_members -> trả về vai trò đã gán.
 * 4. Không có quan hệ, chưa đăng nhập hoặc lỗi -> null.
 */
export async function getAppUserRole(appId: string): Promise<AppRole | null> {
  try {
    const user = await getVerifiedUser();
    return user ? await resolveAppRole(appId, user) : null;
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
  let user: VerifiedUser | null;
  let role: AppRole | null;
  try {
    user = await getVerifiedUser();
    if (!user) {
      return { authorized: false, error: LOGIN_REQUIRED_ERROR };
    }
    role = await resolveAppRole(appId, user);
  } catch (error) {
    console.error("requireAppRole error:", error);
    return { authorized: false, error: "Không thể kiểm tra quyền truy cập lúc này. Vui lòng thử lại." };
  }

  if (!role) {
    return {
      authorized: false,
      error: "Bạn không phải thành viên của ứng dụng này và không có quyền truy cập.",
    };
  }

  if (ROLE_HIERARCHY[role] < ROLE_HIERARCHY[minimumRole]) {
    return {
      authorized: false,
      role,
      error: `Thao tác yêu cầu tối thiểu vai trò ${minimumRole}, vai trò hiện tại của bạn là ${role}.`,
    };
  }

  return {
    authorized: true,
    role,
    userId: user.id,
    userName: user.name || user.email || "User",
  };
}

/**
 * Ràng buộc nghiêm ngặt chỉ dành riêng cho SUPER_ADMIN (quyền đọc từ cơ sở dữ liệu).
 * Ném ngoại lệ ngay lập tức nếu chưa đăng nhập hoặc không phải Quản trị viên hệ thống.
 */
export async function requireSuperAdmin(): Promise<VerifiedUser> {
  const user = await getVerifiedUser();
  if (!user) {
    throw new Error("Yêu cầu đăng nhập để truy cập khu vực quản trị.");
  }
  if (user.platformRole !== "SUPER_ADMIN") {
    throw new Error("Từ chối truy cập: Chỉ Quản trị viên Hệ thống (SUPER_ADMIN) mới có quyền.");
  }
  return user;
}
