import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAppRole: vi.fn(),
  appFindUnique: vi.fn(),
  appUpdate: vi.fn(),
}));

vi.mock("@/server/security/rbac", () => ({
  requireAppRole: mocks.requireAppRole,
}));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    appDefinition: {
      findUnique: mocks.appFindUnique,
      update: mocks.appUpdate,
    },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/security/auth", () => ({ auth: vi.fn() }));

import { getAppRoleLabel, normalizeRoleAliases } from "@/lib/security/roleLabels";
import { updateRoleAliasesAction } from "@/server/actions/memberActions";

describe("roleLabels & updateRoleAliasesAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getAppRoleLabel trả về alias nếu có và fallback về nhãn mặc định", () => {
    const aliases = { EDITOR: "Giảng viên", VIEWER: "Sinh viên" };
    expect(getAppRoleLabel("EDITOR", aliases)).toBe("Giảng viên");
    expect(getAppRoleLabel("VIEWER", aliases)).toBe("Sinh viên");
    expect(getAppRoleLabel("ADMIN", aliases)).toBe("Quản trị viên");
    expect(getAppRoleLabel("OWNER", null)).toBe("Chủ sở hữu");
  });

  it("normalizeRoleAliases loại bỏ chuỗi rỗng và cắt khoảng trắng", () => {
    expect(
      normalizeRoleAliases({
        OWNER: "  Giám đốc  ",
        ADMIN: "   ",
        EDITOR: "Nhân viên",
        VIEWER: "",
      })
    ).toEqual({
      OWNER: "Giám đốc",
      EDITOR: "Nhân viên",
    });
  });

  it("từ chối updateRoleAliasesAction khi người dùng không đủ quyền ADMIN", async () => {
    mocks.requireAppRole.mockResolvedValue({
      authorized: false,
      error: "Không đủ quyền",
    });

    const res = await updateRoleAliasesAction("app_1", { VIEWER: "Sinh viên" });
    expect(res.success).toBe(false);
    expect(mocks.appUpdate).not.toHaveBeenCalled();
  });

  it("lưu roleAliases vào spec.permissions mà không làm mất cấu hình cũ", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "ADMIN", userId: "u1" });
    mocks.appFindUnique.mockResolvedValue({
      spec: {
        appId: "app_1",
        appName: "Đào tạo",
        permissions: { editorCanDelete: false },
        entities: [],
      },
    });
    mocks.appUpdate.mockResolvedValue({});

    const res = await updateRoleAliasesAction("app_1", {
      OWNER: "Hiệu trưởng",
      ADMIN: "Giáo vụ",
      EDITOR: "Giảng viên",
      VIEWER: "Sinh viên",
    });

    expect(res.success).toBe(true);
    expect(res.roleAliases).toEqual({
      OWNER: "Hiệu trưởng",
      ADMIN: "Giáo vụ",
      EDITOR: "Giảng viên",
      VIEWER: "Sinh viên",
    });
    expect(mocks.appUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { appId: "app_1" },
        data: expect.objectContaining({
          spec: expect.objectContaining({
            permissions: expect.objectContaining({
              editorCanDelete: false,
              roleAliases: {
                OWNER: "Hiệu trưởng",
                ADMIN: "Giáo vụ",
                EDITOR: "Giảng viên",
                VIEWER: "Sinh viên",
              },
            }),
          }),
        }),
      })
    );
  });
});

