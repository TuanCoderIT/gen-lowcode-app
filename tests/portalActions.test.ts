import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAppRole: vi.fn(),
  auth: vi.fn(),
  appFindUnique: vi.fn(),
  appUpdate: vi.fn(),
  userFindUnique: vi.fn(),
  userCreate: vi.fn(),
  memberFindUnique: vi.fn(),
  memberCreate: vi.fn(),
  bcryptCompare: vi.fn(),
  bcryptHash: vi.fn(),
}));

vi.mock("@/server/security/rbac", () => ({
  requireAppRole: mocks.requireAppRole,
}));
vi.mock("@/server/security/auth", () => ({
  auth: mocks.auth,
}));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    appDefinition: {
      findUnique: mocks.appFindUnique,
      update: mocks.appUpdate,
    },
    user: {
      findUnique: mocks.userFindUnique,
      create: mocks.userCreate,
    },
    appMember: {
      findUnique: mocks.memberFindUnique,
      create: mocks.memberCreate,
    },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/security/clientIp", () => ({
  getClientIp: vi.fn(async () => `10.1.0.${Math.random()}`),
}));
vi.mock("bcryptjs", () => ({
  default: {
    compare: mocks.bcryptCompare,
    hash: mocks.bcryptHash,
  },
}));

import {
  registerAndJoinPortalAction,
  updateEndUserPortalAction,
} from "@/server/actions/portalActions";

const buildPortalApp = (portal?: Record<string, unknown>) => ({
  appId: "app_portal",
  ownerId: "owner_1",
  spec: {
    appId: "app_portal",
    appName: "Cổng Sinh Viên",
    endUserPortal: portal,
    entities: [],
  },
});

describe("portalActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.bcryptHash.mockResolvedValue("hashed_pw");
  });

  it("từ chối updateEndUserPortalAction khi không đủ quyền ADMIN", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: false, error: "Từ chối" });
    const res = await updateEndUserPortalAction("app_portal", {
      enabled: true,
      defaultRole: "VIEWER",
    });
    expect(res.success).toBe(false);
    expect(mocks.appUpdate).not.toHaveBeenCalled();
  });

  it("chặn đăng ký khi cổng đang đóng", async () => {
    mocks.appFindUnique.mockResolvedValue(buildPortalApp({ enabled: false, defaultRole: "VIEWER" }));
    const res = await registerAndJoinPortalAction({
      appId: "app_portal",
      name: "Nguyễn Văn A",
      email: "a@uni.edu.vn",
      password: "password123",
    });
    expect(res.success).toBe(false);
    expect(res.error).toMatch(/đang đóng/);
  });

  it("chặn email sai tên miền hoặc sai mã mời", async () => {
    mocks.appFindUnique.mockResolvedValue(
      buildPortalApp({
        enabled: true,
        defaultRole: "VIEWER",
        allowedEmailDomains: ["uni.edu.vn"],
        inviteCode: "LOP12A",
      })
    );

    const wrongDomain = await registerAndJoinPortalAction({
      appId: "app_portal",
      name: "Nguyễn Văn A",
      email: "a@gmail.com",
      password: "password123",
      inviteCode: "LOP12A",
    });
    expect(wrongDomain.success).toBe(false);
    expect(wrongDomain.error).toMatch(/tên miền/);

    const wrongCode = await registerAndJoinPortalAction({
      appId: "app_portal",
      name: "Nguyễn Văn A",
      email: "a@uni.edu.vn",
      password: "password123",
      inviteCode: "SAI_MA",
    });
    expect(wrongCode.success).toBe(false);
    expect(wrongCode.error).toMatch(/Mã mời/);
  });

  it("chặn chiếm tài khoản cũ nếu nhập sai mật khẩu", async () => {
    mocks.appFindUnique.mockResolvedValue(buildPortalApp({ enabled: true, defaultRole: "VIEWER" }));
    mocks.userFindUnique.mockResolvedValue({ id: "u_old", passwordHash: "old_hash" });
    mocks.bcryptCompare.mockResolvedValue(false);

    const res = await registerAndJoinPortalAction({
      appId: "app_portal",
      name: "Kẻ mạo danh",
      email: "old@uni.edu.vn",
      password: "wrong_password",
    });
    expect(res.success).toBe(false);
    expect(res.error).toMatch(/đã tồn tại/);
    expect(mocks.memberCreate).not.toHaveBeenCalled();
  });

  it("tạo User mới với platformRole USER và gán đúng defaultRole vào AppMember", async () => {
    mocks.appFindUnique.mockResolvedValue(
      buildPortalApp({
        enabled: true,
        defaultRole: "EDITOR",
        allowedEmailDomains: ["uni.edu.vn"],
        inviteCode: "CS101",
      })
    );
    mocks.userFindUnique.mockResolvedValue(null);
    mocks.userCreate.mockResolvedValue({ id: "u_new" });
    mocks.memberFindUnique.mockResolvedValue(null);
    mocks.memberCreate.mockResolvedValue({});

    const res = await registerAndJoinPortalAction({
      appId: "app_portal",
      name: "Sinh Viên Mới",
      email: "sv1@uni.edu.vn",
      password: "password123",
      inviteCode: "CS101",
    });

    expect(res.success).toBe(true);
    expect(mocks.userCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "sv1@uni.edu.vn",
          platformRole: "USER",
        }),
      })
    );
    expect(mocks.memberCreate).toHaveBeenCalledWith({
      data: {
        appId: "app_portal",
        userId: "u_new",
        role: "EDITOR",
      },
    });
  });
});

