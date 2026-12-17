"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/server/db/prisma";
import { auth, signOut } from "@/server/security/auth";
import { getClientIp } from "@/server/security/clientIp";
import { checkRateLimit } from "@/server/security/rateLimiter";
import { z } from "zod";

const RegisterSchema = z.object({
  name: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export async function registerUserAction(formData: {
  name: string;
  email: string;
  password: string;
}) {
  try {
    // Mỗi IP tối đa 5 lần đăng ký trong 10 phút để chặn tạo tài khoản hàng loạt
    const clientIp = await getClientIp();
    const rateLimit = checkRateLimit(`register_${clientIp}`, 5, 10 * 60 * 1000);
    if (!rateLimit.allowed) {
      return {
        success: false,
        error: `Bạn đăng ký quá nhiều lần. Vui lòng chờ ${rateLimit.retryAfterSeconds} giây rồi thử lại.`,
      };
    }

    const validated = RegisterSchema.parse(formData);
    const email = validated.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return {
        success: false,
        error: "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.",
      };
    }

    const passwordHash = await bcrypt.hash(validated.password, 10);

    // Nếu là user đầu tiên thì cấp quyền SUPER_ADMIN, các user sau là USER
    const userCount = await prisma.user.count();
    const platformRole = userCount === 0 ? "SUPER_ADMIN" : "USER";

    const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      validated.name.trim()
    )}&backgroundColor=2563eb,059669,7c3aed`;

    const newUser = await prisma.user.create({
      data: {
        name: validated.name.trim(),
        email,
        passwordHash,
        platformRole,
        image: avatarUrl,
      },
    });

    return {
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        platformRole: newUser.platformRole,
      },
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues[0]?.message || "Dữ liệu không hợp lệ.",
      };
    }
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Đăng ký tài khoản thất bại.",
    };
  }
}

export async function getCurrentSessionAction() {
  try {
    const session = await auth();
    return session;
  } catch {
    return null;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

/**
 * Điều hướng thông minh sau đăng nhập:
 * - Tôn trọng callbackUrl nội bộ hợp lệ nếu có.
 * - Với người dùng thường không sở hữu app nào và chỉ là thành viên của đúng 1 app,
 *   đưa thẳng vào /app/[appId] thay vì trang chọn Workspace.
 */
export async function getPostLoginRedirectAction(callbackUrl?: string): Promise<string> {
  if (
    callbackUrl &&
    callbackUrl.startsWith("/") &&
    !callbackUrl.startsWith("//") &&
    !callbackUrl.startsWith("/login") &&
    !callbackUrl.startsWith("/register")
  ) {
    return callbackUrl;
  }

  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return "/";

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { platformRole: true },
    });
    if (!user || user.platformRole === "SUPER_ADMIN") {
      return "/";
    }

    const ownedCount = await prisma.appDefinition.count({
      where: { ownerId: userId },
    });
    if (ownedCount > 0) {
      return "/";
    }

    const memberships = await prisma.appMember.findMany({
      where: { userId },
      select: { appId: true },
      take: 2,
    });
    if (memberships.length === 1) {
      return `/app/${memberships[0].appId}`;
    }
    return "/";
  } catch {
    return "/";
  }
}

