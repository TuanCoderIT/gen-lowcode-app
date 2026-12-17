"use server";

import { requireAppRole } from "@/server/security/rbac";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/server/security/auth";
import type { AppRole, Prisma } from "@prisma/client";
import {
  AppSpecSchema,
  RoleAliasesSchema,
  type RoleAliasesConfig,
} from "@/lib/schemas/appSpecSchema";
import { normalizeRoleAliases } from "@/lib/security/roleLabels";

// Vai trò có thể gán qua giao diện. OWNER chỉ xác định qua AppDefinition.ownerId.
const ASSIGNABLE_ROLES = ["ADMIN", "EDITOR", "VIEWER"] as const;
const isAssignableRole = (role: unknown): role is (typeof ASSIGNABLE_ROLES)[number] =>
  typeof role === "string" && (ASSIGNABLE_ROLES as readonly string[]).includes(role);
const INVALID_ROLE_ERROR = "Vai trò không hợp lệ. Chỉ được chọn Quản trị viên, Biên tập viên hoặc Người xem.";

export interface AppMemberItem {
  id: string;
  userId: string;
  role: AppRole;
  createdAt: Date;
  user: {
    name: string | null;
    email: string;
    image: string | null;
    platformRole: string;
  };
}

export async function getAppMembersAction(appId: string): Promise<{
  success: boolean;
  members?: AppMemberItem[];
  ownerId?: string | null;
  error?: string;
}> {
  try {
    const authCheck = await requireAppRole(appId, "VIEWER");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }

    const app = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { ownerId: true },
    });

    if (!app) {
      return { success: false, error: "Không tìm thấy ứng dụng." };
    }

    const members = await prisma.appMember.findMany({
      where: { appId },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            image: true,
            platformRole: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return {
      success: true,
      members: members.map((m) => ({
        id: m.id,
        userId: m.userId,
        role: m.role,
        createdAt: m.createdAt,
        user: {
          name: m.user.name,
          email: m.user.email,
          image: m.user.image,
          platformRole: m.user.platformRole,
        },
      })),
      ownerId: app.ownerId,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể tải danh sách thành viên.",
    };
  }
}

export async function inviteAppMemberAction(
  appId: string,
  email: string,
  role: "ADMIN" | "EDITOR" | "VIEWER"
): Promise<{ success: boolean; error?: string; message?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Bạn cần đăng nhập để thực hiện thao tác này." };
    }
    if (!isAssignableRole(role)) {
      return { success: false, error: INVALID_ROLE_ERROR };
    }

    const app = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { ownerId: true },
    });

    if (!app) {
      return { success: false, error: "Không tìm thấy ứng dụng." };
    }

    // Kiểm tra quyền người mời: Phải là OWNER, ADMIN hoặc SUPER_ADMIN
    const isSuperAdmin = (session.user as { platformRole?: string }).platformRole === "SUPER_ADMIN";
    const isOwner = app.ownerId === session.user.id;

    if (!isSuperAdmin && !isOwner) {
      const myMembership = await prisma.appMember.findUnique({
        where: {
          app_user_unique: {
            appId,
            userId: session.user.id,
          },
        },
      });

      if (!myMembership || (myMembership.role !== "ADMIN" && myMembership.role !== "OWNER")) {
        return { success: false, error: "Chỉ Quản trị viên (Admin) hoặc Chủ sở hữu mới có quyền mời thành viên." };
      }
    }

    const targetEmail = email.trim().toLowerCase();
    const targetUser = await prisma.user.findUnique({
      where: { email: targetEmail },
    });

    if (!targetUser) {
      return {
        success: false,
        error: `Người dùng "${targetEmail}" chưa có tài khoản trong hệ thống. Vui lòng yêu cầu đồng nghiệp đăng ký tài khoản trước.`,
      };
    }

    if (app.ownerId === targetUser.id) {
      return {
        success: false,
        error: "Người dùng này là Chủ sở hữu của ứng dụng, không thể thay đổi quyền qua lời mời.",
      };
    }

    await prisma.appMember.upsert({
      where: {
        app_user_unique: {
          appId,
          userId: targetUser.id,
        },
      },
      update: { role },
      create: {
        appId,
        userId: targetUser.id,
        role,
      },
    });

    revalidatePath(`/app/${appId}`);
    return {
      success: true,
      message: `Đã phân quyền ${role} thành công cho ${targetUser.name || targetEmail}.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể mời thành viên.",
    };
  }
}

export async function updateAppMemberRoleAction(
  appId: string,
  memberId: string,
  newRole: "ADMIN" | "EDITOR" | "VIEWER"
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!isAssignableRole(newRole)) {
      return { success: false, error: INVALID_ROLE_ERROR };
    }

    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) {
      return {
        success: false,
        error: authCheck.error || "Chỉ Quản trị viên (Admin) hoặc Chủ sở hữu mới có quyền đổi vai trò thành viên.",
      };
    }

    const member = await prisma.appMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.appId !== appId) {
      return { success: false, error: "Không tìm thấy thành viên trong ứng dụng này." };
    }

    if (member.role === "OWNER") {
      return { success: false, error: "Không thể thay đổi quyền của Chủ sở hữu." };
    }

    await prisma.appMember.update({
      where: { id: memberId },
      data: { role: newRole },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể cập nhật quyền thành viên.",
    };
  }
}

export async function removeAppMemberAction(
  appId: string,
  memberId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) {
      return {
        success: false,
        error: authCheck.error || "Chỉ Quản trị viên (Admin) hoặc Chủ sở hữu mới có quyền xóa thành viên.",
      };
    }

    const member = await prisma.appMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.appId !== appId) {
      return { success: false, error: "Không tìm thấy thành viên." };
    }

    if (member.role === "OWNER") {
      return { success: false, error: "Không thể xóa Chủ sở hữu khỏi ứng dụng." };
    }

    await prisma.appMember.delete({
      where: { id: memberId },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể xóa thành viên khỏi ứng dụng.",
    };
  }
}

export async function updateRoleAliasesAction(
  appId: string,
  roleAliases: RoleAliasesConfig
): Promise<{ success: boolean; roleAliases?: RoleAliasesConfig; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) {
      return {
        success: false,
        error: authCheck.error || "Chỉ Quản trị viên hoặc Chủ sở hữu mới có quyền cấu hình tên vai trò.",
      };
    }

    const parsedAliases = RoleAliasesSchema.safeParse(roleAliases);
    if (!parsedAliases.success) {
      return { success: false, error: "Dữ liệu tên vai trò không hợp lệ." };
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
      return { success: false, error: "Cấu hình ứng dụng hiện tại không hợp lệ." };
    }

    const normalized = normalizeRoleAliases(parsedAliases.data);
    const updatedSpec = {
      ...parsedSpec.data,
      permissions: {
        ...(parsedSpec.data.permissions ?? {}),
        roleAliases: normalized,
      },
    };

    await prisma.appDefinition.update({
      where: { appId },
      data: { spec: updatedSpec as unknown as Prisma.InputJsonValue },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true, roleAliases: normalized };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể lưu cấu hình tên vai trò.",
    };
  }
}

