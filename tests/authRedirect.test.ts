import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  userFindUnique: vi.fn(),
  appCount: vi.fn(),
  memberFindMany: vi.fn(),
}));

vi.mock("@/server/security/auth", () => ({
  auth: mocks.auth,
  signOut: vi.fn(),
}));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    appDefinition: { count: mocks.appCount },
    appMember: { findMany: mocks.memberFindMany },
  },
}));
vi.mock("@/server/security/clientIp", () => ({ getClientIp: vi.fn(async () => "127.0.0.1") }));
vi.mock("@/server/security/rateLimiter", () => ({ checkRateLimit: vi.fn(() => ({ allowed: true })) }));

import { getPostLoginRedirectAction } from "@/server/actions/authActions";

describe("getPostLoginRedirectAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("giữ callbackUrl nội bộ hợp lệ và chặn open redirect", async () => {
    expect(await getPostLoginRedirectAction("/app/app_demo?tab=data")).toBe("/app/app_demo?tab=data");

    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    mocks.userFindUnique.mockResolvedValue({ platformRole: "USER" });
    mocks.appCount.mockResolvedValue(0);
    mocks.memberFindMany.mockResolvedValue([]);
    expect(await getPostLoginRedirectAction("//evil.com/phish")).toBe("/");
  });

  it("điều hướng thẳng vào /app/[appId] khi USER chỉ thuộc đúng 1 app và không sở hữu app nào", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u_student" } });
    mocks.userFindUnique.mockResolvedValue({ platformRole: "USER" });
    mocks.appCount.mockResolvedValue(0);
    mocks.memberFindMany.mockResolvedValue([{ appId: "app_class_101" }]);

    expect(await getPostLoginRedirectAction()).toBe("/app/app_class_101");
  });

  it("đưa về trang chủ khi user có từ 2 app trở lên hoặc là SUPER_ADMIN", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u_multi" } });
    mocks.userFindUnique.mockResolvedValue({ platformRole: "USER" });
    mocks.appCount.mockResolvedValue(0);
    mocks.memberFindMany.mockResolvedValue([{ appId: "app_1" }, { appId: "app_2" }]);
    expect(await getPostLoginRedirectAction()).toBe("/");

    mocks.userFindUnique.mockResolvedValue({ platformRole: "SUPER_ADMIN" });
    expect(await getPostLoginRedirectAction()).toBe("/");
  });
});

