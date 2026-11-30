import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  appFindUnique: vi.fn(),
  memberFindUnique: vi.fn(),
  userFindUnique: vi.fn(),
}));

vi.mock("@/server/security/auth", () => ({ auth: mocks.auth }));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    appDefinition: { findUnique: mocks.appFindUnique },
    appMember: { findUnique: mocks.memberFindUnique },
    user: { findUnique: mocks.userFindUnique },
  },
}));

import { getAppUserRole, requireAppRole, requireSuperAdmin } from "@/server/security/rbac";

/** Phiên JWT và bản ghi người dùng trong DB khớp nhau. */
const signIn = (id: string, platformRole = "USER") => {
  mocks.auth.mockResolvedValue({ user: { id, name: "Người dùng", platformRole } });
  mocks.userFindUnique.mockResolvedValue({ id, name: "Người dùng", email: `${id}@test.vn`, platformRole });
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.appFindUnique.mockResolvedValue({ ownerId: "owner_1" });
  mocks.memberFindUnique.mockResolvedValue(null);
});

describe("getAppUserRole", () => {
  it("trả về null khi chưa đăng nhập", async () => {
    mocks.auth.mockResolvedValue(null);
    expect(await getAppUserRole("app_1")).toBeNull();
  });
  it("SUPER_ADMIN luôn là OWNER mà không cần tra cứu app", async () => {
    signIn("admin_1", "SUPER_ADMIN");
    expect(await getAppUserRole("app_1")).toBe("OWNER");
    expect(mocks.appFindUnique).not.toHaveBeenCalled();
  });
  it("chủ sở hữu app là OWNER", async () => {
    signIn("owner_1");
    expect(await getAppUserRole("app_1")).toBe("OWNER");
  });
  it("thành viên nhận đúng vai trò đã gán", async () => {
    signIn("user_2");
    mocks.memberFindUnique.mockResolvedValue({ role: "EDITOR" });
    expect(await getAppUserRole("app_1")).toBe("EDITOR");
    expect(mocks.memberFindUnique).toHaveBeenCalledWith({
      where: { app_user_unique: { appId: "app_1", userId: "user_2" } },
    });
  });
  it("người ngoài và app không tồn tại đều trả về null", async () => {
    signIn("user_3");
    expect(await getAppUserRole("app_1")).toBeNull();
    mocks.appFindUnique.mockResolvedValue(null);
    expect(await getAppUserRole("app_khong_co")).toBeNull();
  });
  it("lỗi cơ sở dữ liệu được xử lý thành null (từ chối)", async () => {
    signIn("user_2");
    mocks.appFindUnique.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await getAppUserRole("app_1")).toBeNull();
  });
});

describe("requireAppRole", () => {
  it("yêu cầu đăng nhập", async () => {
    mocks.auth.mockResolvedValue(null);
    const result = await requireAppRole("app_1", "VIEWER");
    expect(result.authorized).toBe(false);
    expect(result.error).toMatch(/đăng nhập/);
  });
  it("từ chối người không phải thành viên", async () => {
    signIn("user_3");
    const result = await requireAppRole("app_1", "VIEWER");
    expect(result).toMatchObject({ authorized: false });
    expect(result.error).toMatch(/không phải thành viên/);
  });
  it("áp dụng đúng thứ bậc OWNER > ADMIN > EDITOR > VIEWER", async () => {
    signIn("user_2");
    mocks.memberFindUnique.mockResolvedValue({ role: "EDITOR" });
    expect((await requireAppRole("app_1", "VIEWER")).authorized).toBe(true);
    expect((await requireAppRole("app_1", "EDITOR")).authorized).toBe(true);
    const denied = await requireAppRole("app_1", "ADMIN");
    expect(denied).toMatchObject({ authorized: false, role: "EDITOR" });
  });
  it("trả về userId khi được phép", async () => {
    signIn("owner_1");
    expect(await requireAppRole("app_1", "OWNER")).toMatchObject({
      authorized: true,
      role: "OWNER",
      userId: "owner_1",
    });
  });
});

describe("quyền đọc từ cơ sở dữ liệu, không tin JWT", () => {
  it("SUPER_ADMIN đã bị hạ quyền mất quyền ngay dù JWT còn ghi SUPER_ADMIN", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "admin_cu", platformRole: "SUPER_ADMIN" } });
    mocks.userFindUnique.mockResolvedValue({ id: "admin_cu", name: null, email: "a@test.vn", platformRole: "USER" });
    expect(await getAppUserRole("app_1")).toBeNull();
    await expect(requireSuperAdmin()).rejects.toThrow(/SUPER_ADMIN/);
  });
  it("tài khoản đã bị xóa bị coi như chưa đăng nhập", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "da_xoa", platformRole: "SUPER_ADMIN" } });
    mocks.userFindUnique.mockResolvedValue(null);
    const result = await requireAppRole("app_1", "VIEWER");
    expect(result.authorized).toBe(false);
    expect(result.error).toMatch(/đăng nhập/);
    await expect(requireSuperAdmin()).rejects.toThrow(/đăng nhập/);
  });
  it("lỗi cơ sở dữ liệu khi kiểm tra quyền dẫn tới từ chối", async () => {
    signIn("user_2");
    mocks.userFindUnique.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await requireAppRole("app_1", "VIEWER")).authorized).toBe(false);
  });
});

describe("requireSuperAdmin", () => {
  it("ném lỗi khi chưa đăng nhập hoặc không phải SUPER_ADMIN", async () => {
    mocks.auth.mockResolvedValue(null);
    await expect(requireSuperAdmin()).rejects.toThrow(/đăng nhập/);
    signIn("user_2");
    await expect(requireSuperAdmin()).rejects.toThrow(/SUPER_ADMIN/);
  });
  it("trả về người dùng khi là SUPER_ADMIN", async () => {
    signIn("admin_1", "SUPER_ADMIN");
    await expect(requireSuperAdmin()).resolves.toMatchObject({ id: "admin_1" });
  });
});
