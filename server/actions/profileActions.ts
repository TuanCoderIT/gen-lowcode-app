"use server";

import { revalidatePath } from "next/cache";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/server/security/auth";
import { prisma } from "@/server/db/prisma";
import { logger } from "@/server/services/logger";

const UpdateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Họ tên phải có ít nhất 2 ký tự")
    .max(80, "Họ tên tối đa 80 ký tự"),
  image: z.string().trim().nullable().optional(),
});

const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: z
      .string()
      .min(6, "Mật khẩu mới phải có ít nhất 6 ký tự")
      .max(100, "Mật khẩu mới tối đa 100 ký tự"),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

const ALLOWED_AVATAR_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
]);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB

export interface ProfileRecentApp {
  appId: string;
  appName: string;
  description: string | null;
  role: string;
  recordCount: number;
  createdAt: string;
}

export interface UserProfileData {
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    platformRole: string;
    createdAt: string;
  };
  stats: {
    ownedAppsCount: number;
    joinedAppsCount: number;
    totalRecordsCreated: number;
  };
  recentApps: ProfileRecentApp[];
}

export async function getMyProfileAction(): Promise<{
  success: boolean;
  data?: UserProfileData;
  error?: string;
}> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Yêu cầu đăng nhập để xem hồ sơ." };
  }

  const userId = session.user.id;

  const [user, ownedApps, memberships, totalRecordsCreated] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        platformRole: true,
        createdAt: true,
      },
    }),
    prisma.appDefinition.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "desc" },
      select: {
        appId: true,
        appName: true,
        description: true,
        createdAt: true,
        _count: { select: { records: true } },
      },
    }),
    prisma.appMember.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        app: {
          select: {
            appId: true,
            appName: true,
            description: true,
            ownerId: true,
            createdAt: true,
            _count: { select: { records: true } },
          },
        },
      },
    }),
    prisma.appDataRecord.count({
      where: {
        createdBy: userId,
        entityName: { not: "__system_audit" },
      },
    }),
  ]);

  if (!user) {
    return { success: false, error: "Không tìm thấy tài khoản người dùng." };
  }

  const ownedAppIds = new Set(ownedApps.map((a) => a.appId));
  const joinedMemberships = memberships.filter(
    (m) => !ownedAppIds.has(m.app.appId)
  );

  const recentApps: ProfileRecentApp[] = [
    ...ownedApps.map((app) => ({
      appId: app.appId,
      appName: app.appName,
      description: app.description,
      role: "OWNER",
      recordCount: app._count.records,
      createdAt: app.createdAt.toISOString(),
    })),
    ...joinedMemberships.map((m) => ({
      appId: m.app.appId,
      appName: m.app.appName,
      description: m.app.description,
      role: m.role,
      recordCount: m.app._count.records,
      createdAt: m.app.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  return {
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        platformRole: user.platformRole,
        createdAt: user.createdAt.toISOString(),
      },
      stats: {
        ownedAppsCount: ownedApps.length,
        joinedAppsCount: joinedMemberships.length,
        totalRecordsCreated,
      },
      recentApps,
    },
  };
}

export async function updateProfileAction(input: {
  name: string;
  image?: string | null;
}): Promise<{
  success: boolean;
  user?: { name: string | null; image: string | null };
  error?: string;
}> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Yêu cầu đăng nhập để cập nhật hồ sơ." };
  }

  const parsed = UpdateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Dữ liệu hồ sơ không hợp lệ.",
    };
  }

  try {
    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: parsed.data.name,
        ...(parsed.data.image !== undefined ? { image: parsed.data.image } : {}),
      },
      select: { name: true, image: true },
    });

    revalidatePath("/");
    revalidatePath("/profile");

    return {
      success: true,
      user: updated,
    };
  } catch (error: unknown) {
    logger.error("updateProfileAction failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      success: false,
      error: "Không thể cập nhật thông tin hồ sơ. Vui lòng thử lại.",
    };
  }
}

export async function uploadAvatarAction(formData: FormData): Promise<{
  success: boolean;
  url?: string;
  error?: string;
}> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Yêu cầu đăng nhập để tải ảnh đại diện." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, error: "Không tìm thấy tệp ảnh hợp lệ." };
  }

  if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
    return {
      success: false,
      error: "Dung lượng ảnh đại diện phải nằm trong khoảng 1B đến 2MB.",
    };
  }

  const ext = path.extname(file.name || "").toLowerCase();
  if (!ALLOWED_AVATAR_EXTENSIONS.has(ext)) {
    return {
      success: false,
      error: "Chỉ hỗ trợ ảnh định dạng PNG, JPG, JPEG, WEBP hoặc GIF.",
    };
  }

  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uniqueName = `avatar_${session.user.id}_${Date.now()}${ext}`;

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const storageBucket =
      process.env.SUPABASE_STORAGE_BUCKET || "genlcdp-uploads";

    let publicUrl = "";

    if (supabaseUrl && supabaseServiceKey) {
      try {
        const objectPath = `avatars/${uniqueName}`;
        const uploadEndpoint = `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/${storageBucket}/${objectPath}`;

        const uploadRes = await fetch(uploadEndpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${supabaseServiceKey}`,
            "Content-Type": file.type || "image/png",
          },
          body: buffer,
        });

        if (uploadRes.ok) {
          publicUrl = `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${storageBucket}/${objectPath}`;
        }
      } catch (cloudErr) {
        logger.warn("Supabase avatar upload failed, falling back to local", {
          error: String(cloudErr),
        });
      }
    }

    if (!publicUrl) {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "avatars");
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, uniqueName), buffer);
      publicUrl = `/uploads/avatars/${uniqueName}`;
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: { image: publicUrl },
    });

    revalidatePath("/");
    revalidatePath("/profile");

    return { success: true, url: publicUrl };
  } catch (error: unknown) {
    logger.error("uploadAvatarAction failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      success: false,
      error: "Không thể tải lên ảnh đại diện. Vui lòng thử lại.",
    };
  }
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Yêu cầu đăng nhập để đổi mật khẩu." };
  }

  const parsed = ChangePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Thông tin mật khẩu không hợp lệ.",
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { passwordHash: true },
    });

    if (!user?.passwordHash) {
      return {
        success: false,
        error: "Tài khoản này chưa thiết lập mật khẩu đăng nhập.",
      };
    }

    const isMatch = await bcrypt.compare(
      parsed.data.currentPassword,
      user.passwordHash
    );
    if (!isMatch) {
      return {
        success: false,
        error: "Mật khẩu hiện tại không chính xác.",
      };
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: session.user.id },
      data: { passwordHash: newHash },
    });

    return { success: true };
  } catch (error: unknown) {
    logger.error("changePasswordAction failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      success: false,
      error: "Không thể đổi mật khẩu lúc này. Vui lòng thử lại.",
    };
  }
}

