import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  requireAppRole: vi.fn(),
  memberFindUnique: vi.fn(),
  memberUpdate: vi.fn(),
  memberDelete: vi.fn(),
}));

vi.mock("@/server/security/auth", () => ({ auth: mocks.auth }));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.requireAppRole }));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    appMember: {
      findUnique: mocks.memberFindUnique,
      update: mocks.memberUpdate,
      delete: mocks.memberDelete,
    },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import {
  inviteAppMemberAction,
  removeAppMemberAction,
  updateAppMemberRoleAction,
} from "@/server/actions/memberActions";

const DENIED_VIEWER = {
  authorized: false,
  role: "VIEWER",
  error: "Thao tác yêu cầu tối thiểu vai trò ADMIN, vai trò hiện tại của bạn là VIEWER.",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.memberFindUnique.mockResolvedValue({ id: "mem_viewer", appId: "app_1", role: "VIEWER" });
});

describe("updateAppMemberRoleAction", () => {
  it("VIEWER không thể tự nâng quyền lên ADMIN", async () => {
    mocks.requireAppRole.mockResolvedValue(DENIED_VIEWER);
    const result = await updateAppMemberRoleAction("app_1", "mem_viewer", "ADMIN");
    expect(result).toEqual({ success: false, error: DENIED_VIEWER.error });
    expect(mocks.requireAppRole).toHaveBeenCalledWith("app_1", "ADMIN");
    expect(mocks.memberUpdate).not.toHaveBeenCalled();
  });

  it("từ chối gán vai trò OWNER gửi trực tiếp lên máy chủ", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "ADMIN", userId: "u_admin" });
    const result = await updateAppMemberRoleAction("app_1", "mem_viewer", "OWNER" as "ADMIN");
    expect(result.success).toBe(false);
    expect(mocks.memberUpdate).not.toHaveBeenCalled();
  });

  it("không sửa thành viên của app khác", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "ADMIN", userId: "u_admin" });
    mocks.memberFindUnique.mockResolvedValue({ id: "mem_x", appId: "app_khac", role: "VIEWER" });
    expect((await updateAppMemberRoleAction("app_1", "mem_x", "EDITOR")).success).toBe(false);
    expect(mocks.memberUpdate).not.toHaveBeenCalled();
  });

  it("ADMIN đổi được vai trò thành viên", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "ADMIN", userId: "u_admin" });
    expect(await updateAppMemberRoleAction("app_1", "mem_viewer", "EDITOR")).toEqual({ success: true });
    expect(mocks.memberUpdate).toHaveBeenCalledWith({ where: { id: "mem_viewer" }, data: { role: "EDITOR" } });
  });
});

describe("removeAppMemberAction", () => {
  it("người không phải ADMIN không xóa được thành viên", async () => {
    mocks.requireAppRole.mockResolvedValue(DENIED_VIEWER);
    expect((await removeAppMemberAction("app_1", "mem_viewer")).success).toBe(false);
    expect(mocks.memberDelete).not.toHaveBeenCalled();
  });

  it("ADMIN xóa được thành viên trong app", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "ADMIN", userId: "u_admin" });
    expect(await removeAppMemberAction("app_1", "mem_viewer")).toEqual({ success: true });
    expect(mocks.memberDelete).toHaveBeenCalledWith({ where: { id: "mem_viewer" } });
  });
});

describe("inviteAppMemberAction", () => {
  it("từ chối vai trò OWNER khi mời", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u_owner" } });
    const result = await inviteAppMemberAction("app_1", "a@b.vn", "OWNER" as "ADMIN");
    expect(result.success).toBe(false);
  });
});
