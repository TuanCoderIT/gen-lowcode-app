import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), requireAppRole: vi.fn(), generateAppSpecText: vi.fn(), findUnique: vi.fn(), userFindUnique: vi.fn(),
}));
vi.mock("@/server/security/auth", () => ({ auth: mocks.auth }));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.requireAppRole }));
vi.mock("@/server/db/prisma", () => ({
  prisma: { appDefinition: { findUnique: mocks.findUnique }, user: { findUnique: mocks.userFindUnique } },
}));
vi.mock("@/lib/ai/generateAppSpec", () => ({ generateAppSpecText: mocks.generateAppSpecText }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { createAppFromTemplateAction, generateAppAction, refineAppAction } from "@/server/actions/aiActions";
import { createDemoScenarioAction } from "@/server/actions/scenarioActions";
import type { AppSpec } from "@/lib/schemas/appSpecSchema";

beforeEach(() => vi.resetAllMocks());

it("từ chối tạo app và demo khi chưa đăng nhập trước khi gọi AI hoặc DB", async () => {
  mocks.auth.mockResolvedValue(null);
  expect((await generateAppAction("Tạo CRM")).success).toBe(false);
  expect((await createDemoScenarioAction("Tạo CRM demo")).success).toBe(false);
  expect(mocks.generateAppSpecText).not.toHaveBeenCalled();
  expect(mocks.findUnique).not.toHaveBeenCalled();
});

it("từ chối refine khi không có quyền ADMIN trước khi gọi AI hoặc DB", async () => {
  mocks.requireAppRole.mockResolvedValue({ authorized: false, error: "Yêu cầu quyền ADMIN." });
  expect(await refineAppAction("app_test", "Thêm cột")).toEqual({ success: false, error: "Yêu cầu quyền ADMIN." });
  expect(mocks.requireAppRole).toHaveBeenCalledWith("app_test", "ADMIN");
  expect(mocks.generateAppSpecText).not.toHaveBeenCalled();
  expect(mocks.findUnique).not.toHaveBeenCalled();
});

it("từ chối thành viên chỉ được mời tạo ứng dụng bằng cả ba cách", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "member" } });
  mocks.userFindUnique.mockResolvedValue({ platformRole: "USER", ownedApps: [], memberships: [{ appId: "app_invite" }] });

  const denied = { success: false, error: "Tài khoản của bạn chỉ có quyền sử dụng các ứng dụng được mời." };
  expect(await createAppFromTemplateAction({} as AppSpec)).toEqual(denied);
  expect(await generateAppAction("Tạo CRM")).toEqual(denied);
  expect(await createDemoScenarioAction("Tạo CRM demo")).toEqual(denied);
  expect(mocks.generateAppSpecText).not.toHaveBeenCalled();
  expect(mocks.findUnique).not.toHaveBeenCalled();
});
