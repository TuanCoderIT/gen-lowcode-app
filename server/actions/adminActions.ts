"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { requireSuperAdmin } from "@/server/security/rbac";
import { AppSpec } from "@/lib/schemas/appSpecSchema";

export interface ThemeDistributionItem {
  theme: string;
  label: string;
  count: number;
  color: string;
}

export interface TopAppItem {
  appId: string;
  appName: string;
  recordCount: number;
  ownerName: string;
}

export interface RecentAppItem {
  appId: string;
  appName: string;
  createdAt: string;
  ownerName: string;
  theme: string;
}

export interface SystemHealthData {
  database: {
    status: "HEALTHY" | "ERROR";
    latencyMs: number;
    error?: string;
  };
  ai: {
    status: "READY" | "NOT_CONFIGURED";
    model: string;
  };
  auth: {
    status: "ACTIVE";
    provider: string;
  };
}

export interface PlatformStats {
  totalUsers: number;
  newUsersLast7Days: number;
  superAdminCount: number;
  citizenDevCount: number;

  totalApps: number;
  newAppsLast7Days: number;

  totalRecords: number;
  newRecordsLast7Days: number;
  averageRecordsPerApp: number;

  themeDistribution: ThemeDistributionItem[];
  topAppsByRecords: TopAppItem[];
  recentApps: RecentAppItem[];
  systemHealth: SystemHealthData;
}

const THEME_MAP: Record<string, { label: string; color: string }> = {
  blue: { label: "Xanh dương (Blue)", color: "#3b82f6" },
  emerald: { label: "Xanh ngọc (Emerald)", color: "#10b981" },
  violet: { label: "Tím (Violet)", color: "#8b5cf6" },
  amber: { label: "Hổ phách (Amber)", color: "#f59e0b" },
  rose: { label: "Đỏ hồng (Rose)", color: "#f43f5e" },
};

export async function getPlatformStatsAction(): Promise<{
  success: boolean;
  data?: PlatformStats;
  error?: string;
}> {
  try {
    await requireSuperAdmin();

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // 1. Thống kê Users
    const [totalUsers, newUsersLast7Days, superAdminCount] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.user.count({ where: { platformRole: "SUPER_ADMIN" } }),
    ]);
    const citizenDevCount = Math.max(totalUsers - superAdminCount, 0);

    // 2. Thống kê Apps
    const [totalApps, newAppsLast7Days, allApps] = await Promise.all([
      prisma.appDefinition.count(),
      prisma.appDefinition.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.appDefinition.findMany({
        select: {
          appId: true,
          appName: true,
          spec: true,
          createdAt: true,
          owner: {
            select: { name: true, email: true },
          },
          _count: {
            select: { records: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // 3. Thống kê Records
    const [totalRecords, newRecordsLast7Days] = await Promise.all([
      prisma.appDataRecord.count(),
      prisma.appDataRecord.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    ]);

    const averageRecordsPerApp =
      totalApps > 0 ? Math.round(totalRecords / totalApps) : 0;

    // 4. Phân bố Theme
    const themeCounts: Record<string, number> = {
      blue: 0,
      emerald: 0,
      violet: 0,
      amber: 0,
      rose: 0,
    };

    allApps.forEach((app) => {
      const spec = app.spec as unknown as AppSpec;
      const themeKey = spec?.theme && THEME_MAP[spec.theme] ? spec.theme : "blue";
      themeCounts[themeKey] = (themeCounts[themeKey] || 0) + 1;
    });

    const themeDistribution: ThemeDistributionItem[] = Object.entries(THEME_MAP).map(
      ([key, info]) => ({
        theme: key,
        label: info.label,
        count: themeCounts[key] || 0,
        color: info.color,
      })
    );

    // 5. Top 5 Apps theo lượng bản ghi
    const sortedByRecords = [...allApps].sort(
      (a, b) => (b._count?.records || 0) - (a._count?.records || 0)
    );

    const topAppsByRecords: TopAppItem[] = sortedByRecords.slice(0, 5).map((app) => ({
      appId: app.appId,
      appName: app.appName,
      recordCount: app._count?.records || 0,
      ownerName: app.owner?.name || app.owner?.email || "Hệ thống / Mặc định",
    }));

    // 6. Danh sách 5 Apps mới nhất
    const recentApps: RecentAppItem[] = allApps.slice(0, 5).map((app) => {
      const spec = app.spec as unknown as AppSpec;
      return {
        appId: app.appId,
        appName: app.appName,
        createdAt: app.createdAt.toISOString(),
        ownerName: app.owner?.name || app.owner?.email || "Hệ thống / Mặc định",
        theme: spec?.theme || "blue",
      };
    });

    // 7. Đo lường sức khỏe hệ thống
    let dbStatus: "HEALTHY" | "ERROR" = "HEALTHY";
    let dbLatency = 0;
    let dbErrorMsg: string | undefined;

    try {
      const start = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      dbLatency = Date.now() - start;
    } catch (dbErr) {
      dbStatus = "ERROR";
      dbErrorMsg = dbErr instanceof Error ? dbErr.message : "Lỗi kết nối CSDL";
    }

    const aiConfigured = !!(
      process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY
    );

    const systemHealth: SystemHealthData = {
      database: {
        status: dbStatus,
        latencyMs: dbLatency,
        error: dbErrorMsg,
      },
      ai: {
        status: aiConfigured ? "READY" : "NOT_CONFIGURED",
        model: "Gemini 3.6 Flash / 3.5 Flash Lite",
      },
      auth: {
        status: "ACTIVE",
        provider: "NextAuth v5 (JWT HttpOnly)",
      },
    };

    return {
      success: true,
      data: {
        totalUsers,
        newUsersLast7Days,
        superAdminCount,
        citizenDevCount,
        totalApps,
        newAppsLast7Days,
        totalRecords,
        newRecordsLast7Days,
        averageRecordsPerApp,
        themeDistribution,
        topAppsByRecords,
        recentApps,
        systemHealth,
      },
    };
  } catch (error) {
    console.error("getPlatformStatsAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Lỗi khi lấy dữ liệu thống kê",
    };
  }
}

export interface AdminUserItem {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  platformRole: "SUPER_ADMIN" | "USER";
  createdAt: string;
  updatedAt: string;
  ownedAppsCount: number;
  membershipsCount: number;
  ownedAppsPreview: {
    appId: string;
    appName: string;
  }[];
}

/**
 * Lấy danh sách toàn bộ người dùng trong hệ thống (có hỗ trợ tìm kiếm và lọc vai trò)
 */
export async function getAllUsersAction(
  searchQuery?: string,
  roleFilter?: string
): Promise<{
  success: boolean;
  users?: AdminUserItem[];
  currentUserId?: string;
  error?: string;
}> {
  try {
    const currentUser = await requireSuperAdmin();

    const where: Prisma.UserWhereInput = {};

    if (roleFilter && (roleFilter === "SUPER_ADMIN" || roleFilter === "USER")) {
      where.platformRole = roleFilter;
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        platformRole: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            ownedApps: true,
            memberships: true,
          },
        },
        ownedApps: {
          select: {
            appId: true,
            appName: true,
          },
          take: 3,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const mappedUsers: AdminUserItem[] = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
      platformRole: u.platformRole as "SUPER_ADMIN" | "USER",
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
      ownedAppsCount: u._count.ownedApps,
      membershipsCount: u._count.memberships,
      ownedAppsPreview: u.ownedApps,
    }));

    return {
      success: true,
      users: mappedUsers,
      currentUserId: currentUser.id,
    };
  } catch (error) {
    console.error("getAllUsersAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể lấy danh sách người dùng",
    };
  }
}

/**
 * Thay đổi vai trò nền tảng của người dùng (Thăng cấp lên SUPER_ADMIN hoặc hạ xuống USER)
 */
export async function updateUserPlatformRoleAction(
  targetUserId: string,
  newRole: "SUPER_ADMIN" | "USER"
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const currentUser = await requireSuperAdmin();

    // Ràng buộc an toàn 1: Không cho phép tự thay đổi vai trò của chính mình
    if (currentUser.id === targetUserId) {
      return {
        success: false,
        error: "Bạn không thể tự thay đổi vai trò nền tảng của chính mình.",
      };
    }

    // Ràng buộc an toàn 2: Nếu hạ quyền xuống USER, phải đảm bảo còn ít nhất một Super Admin khác
    if (newRole === "USER") {
      const remainingSuperAdmins = await prisma.user.count({
        where: {
          platformRole: "SUPER_ADMIN",
          id: { not: targetUserId },
        },
      });

      if (remainingSuperAdmins < 1) {
        return {
          success: false,
          error: "Không thể hạ cấp. Hệ thống bắt buộc phải có ít nhất một Quản trị viên (SUPER_ADMIN).",
        };
      }
    }

    await prisma.user.update({
      where: { id: targetUserId },
      data: { platformRole: newRole },
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    console.error("updateUserPlatformRoleAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể cập nhật vai trò người dùng",
    };
  }
}

/**
 * Xóa người dùng khỏi hệ thống (Chỉ SUPER_ADMIN mới có quyền)
 */
export async function deleteUserAsAdminAction(
  targetUserId: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const currentUser = await requireSuperAdmin();

    // Ràng buộc an toàn: Không cho phép tự xóa chính mình
    if (currentUser.id === targetUserId) {
      return {
        success: false,
        error: "Bạn không thể tự xóa tài khoản của chính mình.",
      };
    }

    // Kiểm tra nếu là Super Admin, phải đảm bảo còn người khác
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { platformRole: true },
    });

    if (targetUser?.platformRole === "SUPER_ADMIN") {
      const remainingSuperAdmins = await prisma.user.count({
        where: {
          platformRole: "SUPER_ADMIN",
          id: { not: targetUserId },
        },
      });

      if (remainingSuperAdmins < 1) {
        return {
          success: false,
          error: "Không thể xóa Super Admin duy nhất của hệ thống.",
        };
      }
    }

    await prisma.user.delete({
      where: { id: targetUserId },
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    console.error("deleteUserAsAdminAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể xóa người dùng",
    };
  }
}

export interface AdminAppItem {
  id: string;
  appId: string;
  appName: string;
  description: string | null;
  theme: string;
  entityCount: number;
  totalFieldsCount: number;
  recordCount: number;
  memberCount: number;
  ownerName: string;
  ownerEmail: string;
  createdAt: string;
  updatedAt: string;
  spec: unknown;
}

/**
 * Lấy danh sách toàn bộ ứng dụng trên hệ thống (kèm thông tin chi tiết và đếm bản ghi)
 */
export async function getAllAppsAdminAction(
  searchQuery?: string
): Promise<{
  success: boolean;
  apps?: AdminAppItem[];
  error?: string;
}> {
  try {
    await requireSuperAdmin();

    const where: Prisma.AppDefinitionWhereInput = {};

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.trim();
      where.OR = [
        { appName: { contains: q, mode: "insensitive" } },
        { appId: { contains: q, mode: "insensitive" } },
      ];
    }

    const apps = await prisma.appDefinition.findMany({
      where,
      select: {
        id: true,
        appId: true,
        appName: true,
        description: true,
        spec: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: {
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            records: true,
            members: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const mappedApps: AdminAppItem[] = apps.map((app) => {
      const spec = app.spec as unknown as AppSpec;
      const entityCount = spec?.entities?.length || 0;
      const totalFieldsCount =
        spec?.entities?.reduce((sum, e) => sum + (e.fields?.length || 0), 0) || 0;
      const theme = spec?.theme || "blue";

      return {
        id: app.id,
        appId: app.appId,
        appName: app.appName,
        description: app.description,
        theme,
        entityCount,
        totalFieldsCount,
        recordCount: app._count?.records || 0,
        memberCount: app._count?.members || 0,
        ownerName: app.owner?.name || "Hệ thống / Mặc định",
        ownerEmail: app.owner?.email || "N/A",
        createdAt: app.createdAt.toISOString(),
        updatedAt: app.updatedAt.toISOString(),
        spec: app.spec,
      };
    });

    return {
      success: true,
      apps: mappedApps,
    };
  } catch (error) {
    console.error("getAllAppsAdminAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể lấy danh sách ứng dụng",
    };
  }
}

/**
 * Xóa một ứng dụng bất kỳ trên sàn (Dọn dẹp app rác, cascade tự xóa records và members)
 */
export async function deleteAppAsAdminAction(
  targetAppId: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await requireSuperAdmin();

    const existingApp = await prisma.appDefinition.findUnique({
      where: { appId: targetAppId },
      select: { appId: true },
    });

    if (!existingApp) {
      return {
        success: false,
        error: `Ứng dụng với mã ${targetAppId} không tồn tại.`,
      };
    }

    // Xóa AppDefinition - Prisma Cascade tự dọn dẹp app_data_records và app_members
    await prisma.appDefinition.delete({
      where: { appId: targetAppId },
    });

    revalidatePath("/admin/apps");
    revalidatePath("/admin");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("deleteAppAsAdminAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể xóa ứng dụng",
    };
  }
}

export interface PlatformUsageStats {
  aiUsage: {
    totalEstimatedCalls: number;
    appGenerations: number;
    schemaRefines: number;
    mockDataGenerations: number;
    estimatedTokensConsumed: number;
    model: string;
    avgLatencyMs: number;
  };
  storageUsage: {
    totalRecords: number;
    businessRecords: number;
    auditRecords: number;
    estimatedDataSizeKb: number;
  };
  actionBreakdown: {
    createRecord: number;
    updateRecord: number;
    deleteRecord: number;
    refineSchema: number;
    bulkImport: number;
    other: number;
  };
  topActiveUsers: {
    id: string;
    name: string;
    email: string;
    ownedAppsCount: number;
    platformRole: string;
  }[];
  quotaTiers: {
    tierName: string;
    badge: string;
    targetAudience: string;
    appsLimit: string;
    recordsLimit: string;
    aiLimit: string;
    price: string;
    isCurrentDefault: boolean;
  }[];
}

/**
 * Trích xuất thống kê tiêu thụ tài nguyên, ước tính AI và hạn mức hệ thống
 */
export async function getPlatformUsageAction(): Promise<{
  success: boolean;
  data?: PlatformUsageStats;
  error?: string;
}> {
  try {
    await requireSuperAdmin();

    const [totalApps, totalRecords, auditRecords, topUsers] = await Promise.all([
      prisma.appDefinition.count(),
      prisma.appDataRecord.count(),
      prisma.appDataRecord.findMany({
        where: { entityName: "__system_audit" },
        select: { data: true, createdAt: true },
        take: 1000,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          platformRole: true,
          _count: { select: { ownedApps: true } },
        },
        orderBy: { ownedApps: { _count: "desc" } },
        take: 5,
      }),
    ]);

    // Phân tích Audit Trail
    let createRecord = 0;
    let updateRecord = 0;
    let deleteRecord = 0;
    let refineSchema = 0;
    let bulkImport = 0;
    let other = 0;

    auditRecords.forEach((rec) => {
      const payload = rec.data as Record<string, unknown> | null;
      const action = payload?.action;
      if (action === "CREATE_RECORD") createRecord++;
      else if (action === "UPDATE_RECORD") updateRecord++;
      else if (action === "DELETE_RECORD") deleteRecord++;
      else if (action === "REFINE_SCHEMA") refineSchema++;
      else if (action === "BULK_IMPORT") bulkImport++;
      else other++;
    });

    const businessRecords = Math.max(totalRecords - auditRecords.length, 0);
    const estimatedDataSizeKb = Math.round(totalRecords * 1.8);

    // Ước tính AI
    const appGenerations = totalApps;
    const schemaRefines = refineSchema;
    const mockDataGenerations = Math.max(Math.floor(totalApps * 0.7), 1);
    const totalEstimatedCalls = appGenerations + schemaRefines + mockDataGenerations;
    const estimatedTokensConsumed = totalEstimatedCalls * 2150;

    const topActiveUsers = topUsers.map((u) => ({
      id: u.id,
      name: u.name || "Chưa đặt tên",
      email: u.email,
      ownedAppsCount: u._count.ownedApps,
      platformRole: u.platformRole,
    }));

    const quotaTiers = [
      {
        tierName: "Gói Cơ Bản (Citizen Dev)",
        badge: "Đang áp dụng",
        targetAudience: "Người dùng cá nhân & sinh viên thử nghiệm",
        appsLimit: "Tối đa 5 Ứng dụng",
        recordsLimit: "500 Bản ghi / Ứng dụng",
        aiLimit: "30 Lượt Prompt AI / ngày",
        price: "Miễn phí 100%",
        isCurrentDefault: true,
      },
      {
        tierName: "Gói Chuyên Nghiệp (Team SaaS)",
        badge: "Khuyên dùng",
        targetAudience: "Doanh nghiệp vừa & nhỏ, nhóm làm việc",
        appsLimit: "Tối đa 50 Ứng dụng",
        recordsLimit: "50.000 Bản ghi / Ứng dụng",
        aiLimit: "Không giới hạn Prompt AI",
        price: "299.000 đ / tháng",
        isCurrentDefault: false,
      },
      {
        tierName: "Gói Doanh Nghiệp (Enterprise)",
        badge: "Tùy biến cao",
        targetAudience: "Tổ chức lớn, phòng ban chuyên biệt",
        appsLimit: "Không giới hạn",
        recordsLimit: "Không giới hạn (Cụm DB riêng)",
        aiLimit: "Mô hình Gemini Fine-tuned riêng",
        price: "Liên hệ vận hành",
        isCurrentDefault: false,
      },
    ];

    return {
      success: true,
      data: {
        aiUsage: {
          totalEstimatedCalls,
          appGenerations,
          schemaRefines,
          mockDataGenerations,
          estimatedTokensConsumed,
          model: "Gemini 3.6 Flash / 3.5 Flash Lite",
          avgLatencyMs: 2400,
        },
        storageUsage: {
          totalRecords,
          businessRecords,
          auditRecords: auditRecords.length,
          estimatedDataSizeKb,
        },
        actionBreakdown: {
          createRecord,
          updateRecord,
          deleteRecord,
          refineSchema,
          bulkImport,
          other,
        },
        topActiveUsers,
        quotaTiers,
      },
    };
  } catch (error) {
    console.error("getPlatformUsageAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể lấy số liệu tài nguyên",
    };
  }
}




