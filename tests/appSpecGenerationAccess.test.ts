import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), requireAppRole: vi.fn(), generateAppSpecText: vi.fn(), findUnique: vi.fn(),
}));
vi.mock("@/server/security/auth", () => ({ auth: mocks.auth }));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.requireAppRole }));
vi.mock("@/server/db/prisma", () => ({ prisma: { appDefinition: { findUnique: mocks.findUnique } } }));
vi.mock("@/lib/ai/generateAppSpec", () => ({ generateAppSpecText: mocks.generateAppSpecText }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { generateAppAction, refineAppAction } from "@/server/actions/aiActions";
import { createDemoScenarioAction } from "@/server/actions/scenarioActions";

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
