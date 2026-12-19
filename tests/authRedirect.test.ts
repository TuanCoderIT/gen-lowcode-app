import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  userFindUnique: vi.fn(),
}));

vi.mock("@/server/security/auth", () => ({
  auth: mocks.auth,
  signOut: vi.fn(),
}));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
  },
}));
vi.mock("@/server/security/clientIp", () => ({ getClientIp: vi.fn(async () => "127.0.0.1") }));
vi.mock("@/server/security/rateLimiter", () => ({ checkRateLimit: vi.fn(() => ({ allowed: true })) }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));

import { getPostLoginRedirectAction } from "@/server/actions/authActions";
import { requireHomeAccess } from "@/server/security/homeAccess";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "u1" } });
  mocks.userFindUnique.mockResolvedValue({ platformRole: "USER", ownedApps: [], memberships: [] });
});

describe("getPostLoginRedirectAction", () => {
  it("giữ callbackUrl nội bộ hợp lệ và chặn open redirect", async () => {
    expect(await getPostLoginRedirectAction("/app/app_demo?tab=data")).toBe("/app/app_demo?tab=data");
    expect(await getPostLoginRedirectAction("//evil.com/phish")).toBe("/");
  });

  it("điều hướng thẳng vào /app/[appId] khi USER chỉ thuộc đúng 1 app và không sở hữu app nào", async () => {
    mocks.userFindUnique.mockResolvedValue({ platformRole: "USER", ownedApps: [], memberships: [{ appId: "app_class_101" }] });
    expect(await getPostLoginRedirectAction()).toBe("/app/app_class_101");
  });

  it("đưa về trang chủ khi user chưa có app", async () => {
    expect(await getPostLoginRedirectAction()).toBe("/");
  });
});

describe("truy cập trực tiếp trang chủ", () => {
  it("chuyển khách chưa đăng nhập đến trang đăng nhập", async () => {
    mocks.auth.mockResolvedValue(null);
    await expect(requireHomeAccess()).rejects.toThrow("redirect:/login");
  });

  it.each([
    [[{ appId: "app_1" }], "/app/app_1"],
    [[{ appId: "app_1" }, { appId: "app_2" }], "/app"],
  ])("chuyển thành viên chỉ được mời đến ứng dụng", async (memberships, destination) => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", platformRole: "SUPER_ADMIN" } });
    mocks.userFindUnique.mockResolvedValue({ platformRole: "USER", ownedApps: [], memberships });
    await expect(requireHomeAccess()).rejects.toThrow(new RegExp(`^redirect:${destination}$`));
  });

  it.each([
    { platformRole: "USER", ownedApps: [], memberships: [] },
    { platformRole: "USER", ownedApps: [{ id: "owned" }], memberships: [{ appId: "invited" }] },
    { platformRole: "SUPER_ADMIN", ownedApps: [], memberships: [{ appId: "invited" }] },
  ])("mở trang chủ cho tài khoản có quyền tạo ứng dụng", async (user) => {
    mocks.userFindUnique.mockResolvedValue(user);
    await expect(requireHomeAccess()).resolves.toMatchObject({ userId: "u1", isSuperAdmin: user.platformRole === "SUPER_ADMIN" });
  });
});

