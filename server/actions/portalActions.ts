"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";
import { requireAppRole } from "@/server/security/rbac";
import { getClientIp } from "@/server/security/clientIp";
import { checkRateLimit } from "@/server/security/rateLimiter";
import {
  AppSpecSchema,
  EndUserPortalSchema,
  type EndUserPortalConfig,
} from "@/lib/schemas/appSpecSchema";

const PortalRegisterSchema = z.object({
  appId: z.string().min(1),
  name: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
  inviteCode: z.string().optional(),
});

function normalizeDomains(domains?: string[]): string[] | undefined {
  if (!domains) return undefined;
  const cleaned = domains
    .map((d) => d.trim().toLowerCase().replace(/^@+/, ""))
    .filter((d) => d.length > 0);
  return cleaned.length > 0 ? Array.from(new Set(cleaned)) : undefined;
}

function validatePortalPolicy(
  portal: EndUserPortalConfig | undefined,
  email: string,
  inviteCode?: string
): { valid: boolean; error?: string } {
  if (!portal?.enabled) {
    return { valid: false, error: "Cổng tự đăng ký của ứng dụng này hiện đang đóng." };
  }

  const domains = normalizeDomains(portal.allowedEmailDomains);
  if (domains && domains.length > 0) {
    const emailDomain = email.split("@")[1]?.toLowerCase() ?? "";
    if (!domains.includes(emailDomain)) {
      return {
        valid: false,
        error: `Chỉ chấp nhận email thuộc tên miền: ${domains.map((d) => `@${d}`).join(", ")}.`,
      };
    }
  }

  const expectedCode = portal.inviteCode?.trim();
  if (expectedCode && inviteCode?.trim() !== expectedCode) {
    return { valid: false, error: "Mã mời hoặc mã lớp không chính xác." };
  }

  return { valid: true };
}

export async function updateEndUserPortalAction(
  appId: string,
  config: EndUserPortalConfig
): Promise<{ success: boolean; endUserPortal?: EndUserPortalConfig; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) {
      return {
        success: false,
        error: authCheck.error || "Chỉ Quản trị viên hoặc Chủ sở hữu mới có quyền cấu hình cổng đăng ký.",
      };
    }

    const parsedConfig = EndUserPortalSchema.safeParse(config);
    if (!parsedConfig.success) {
      return { success: false, error: "Cấu hình cổng người dùng cuối không hợp lệ." };
    }

    const app = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { spec: true },
    });
    if (!app) {
      return { success: false, error: "Không tìm thấy ứng dụng." };
    }

    const parsedSpec = AppSpecSchema.safeParse(app.spec);
    if (!parsedSpec.success) {
      return { success: false, error: "Đặc tả ứng dụng hiện tại không hợp lệ." };
    }

    const normalized: EndUserPortalConfig = {
      enabled: parsedConfig.data.enabled,
      defaultRole: parsedConfig.data.defaultRole ?? "VIEWER",
      allowedEmailDomains: normalizeDomains(parsedConfig.data.allowedEmailDomains),
      inviteCode: parsedConfig.data.inviteCode?.trim() || undefined,
      welcomeTitle: parsedConfig.data.welcomeTitle?.trim() || undefined,
      welcomeDescription: parsedConfig.data.welcomeDescription?.trim() || undefined,
    };

    const updatedSpec = {
      ...parsedSpec.data,
      endUserPortal: normalized,
    };

    await prisma.appDefinition.update({
      where: { appId },
      data: { spec: updatedSpec as unknown as Prisma.InputJsonValue },
    });

    revalidatePath(`/app/${appId}`);
    revalidatePath(`/portal/${appId}`);
    return { success: true, endUserPortal: normalized };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể lưu cấu hình cổng người dùng cuối.",
    };
  }
}

export async function registerAndJoinPortalAction(input: {
  appId: string;
  name: string;
  email: string;
  password: string;
  inviteCode?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const clientIp = await getClientIp();
    const rateLimit = checkRateLimit(`portal_reg_${clientIp}`, 10, 10 * 60 * 1000);
    if (!rateLimit.allowed) {
      return {
        success: false,
        error: `Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ${rateLimit.retryAfterSeconds} giây.`,
      };
    }

    const validated = PortalRegisterSchema.parse(input);
    const email = validated.email.toLowerCase();

    const app = await prisma.appDefinition.findUnique({
      where: { appId: validated.appId },
      select: { appId: true, ownerId: true, spec: true },
    });
    if (!app) {
      return { success: false, error: "Không tìm thấy ứng dụng." };
    }

    const parsedSpec = AppSpecSchema.safeParse(app.spec);
    if (!parsedSpec.success) {
      return { success: false, error: "Cấu hình ứng dụng không hợp lệ." };
    }

    const portal = parsedSpec.data.endUserPortal;
    const policy = validatePortalPolicy(portal, email, validated.inviteCode);
    if (!policy.valid) {
      return { success: false, error: policy.error };
    }

    const assignedRole = portal?.defaultRole ?? "VIEWER";
    const existingUser = await prisma.user.findUnique({ where: { email } });

    let userId: string;
    if (existingUser) {
      const passwordMatched =
        !!existingUser.passwordHash &&
        (await bcrypt.compare(validated.password, existingUser.passwordHash));
      if (!passwordMatched) {
        return {
          success: false,
          error:
            "Email này đã tồn tại trên hệ thống. Vui lòng nhập đúng mật khẩu hiện tại hoặc chuyển sang tab Đăng nhập.",
        };
      }
      userId = existingUser.id;
    } else {
      const passwordHash = await bcrypt.hash(validated.password, 10);
      const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
        validated.name
      )}&backgroundColor=2563eb,059669,7c3aed`;
      const created = await prisma.user.create({
        data: {
          name: validated.name,
          email,
          passwordHash,
          platformRole: "USER",
          image: avatarUrl,
        },
      });
      userId = created.id;
    }

    if (app.ownerId !== userId) {
      const existingMember = await prisma.appMember.findUnique({
        where: { app_user_unique: { appId: app.appId, userId } },
      });
      if (!existingMember) {
        await prisma.appMember.create({
          data: {
            appId: app.appId,
            userId,
            role: assignedRole,
          },
        });
      }
    }

    revalidatePath(`/app/${app.appId}`);
    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0]?.message || "Dữ liệu không hợp lệ." };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Đăng ký tham gia thất bại.",
    };
  }
}

export async function joinPortalExistingSessionAction(
  appId: string,
  inviteCode?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "Phiên đăng nhập không hợp lệ." };
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, platformRole: true },
    });
    if (!user) {
      return { success: false, error: "Không tìm thấy tài khoản." };
    }

    const app = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { appId: true, ownerId: true, spec: true },
    });
    if (!app) {
      return { success: false, error: "Không tìm thấy ứng dụng." };
    }

    // Nếu đã là thành viên, chủ sở hữu hoặc SUPER_ADMIN thì cho vào thẳng app.
    if (user.platformRole === "SUPER_ADMIN" || app.ownerId === user.id) {
      return { success: true };
    }
    const existingMember = await prisma.appMember.findUnique({
      where: { app_user_unique: { appId, userId: user.id } },
    });
    if (existingMember) {
      return { success: true };
    }

    const parsedSpec = AppSpecSchema.safeParse(app.spec);
    if (!parsedSpec.success) {
      return { success: false, error: "Cấu hình ứng dụng không hợp lệ." };
    }

    const portal = parsedSpec.data.endUserPortal;
    const policy = validatePortalPolicy(portal, user.email, inviteCode);
    if (!policy.valid) {
      return { success: false, error: policy.error };
    }

    await prisma.appMember.create({
      data: {
        appId,
        userId: user.id,
        role: portal?.defaultRole ?? "VIEWER",
      },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể tham gia ứng dụng.",
    };
  }
}

