import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn(), auth: vi.fn(), transaction: vi.fn() }));
vi.mock("@/server/db/prisma", () => ({ prisma: {
  appDataRecord: { findMany: mocks.findMany, findFirst: mocks.findFirst }, $transaction: mocks.transaction,
} }));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.auth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { APP_TEMPLATES } from "@/lib/templates/appTemplates";
import { assertGroupRecordWrite, recordAccessScope } from "@/server/services/groupAccess";
import { assertBusinessConfig } from "@/server/services/businessRecords";
import { allowsPublicRelationLookup, pickPublicEntity, validatePublicSubmission } from "@/lib/public-form/publicForm";
import { saveGroupAccessAction } from "@/server/actions/groupAccessActions";
import { prisma } from "@/server/db/prisma";

const spec = AppSpecSchema.parse(APP_TEMPLATES.find((template) => template.id === "training-center")?.appSpec);
const viewer = { role: "VIEWER", userId: "student_1" } as const;
const editor = { role: "EDITOR", userId: "tutor_1" } as const;
const terminal = { AND: [{ id: { in: [] } }] };
const appId = spec.appId;

beforeEach(() => {
  vi.resetAllMocks();
  mocks.findMany.mockResolvedValue([{ data: { user_id: "student_1", class_id: "class_a" } }]);
});

describe("quyền theo ghi danh", () => {
  it("mẫu trung tâm có cấu hình hợp lệ và bảng ghi danh không xuất hiện ở biểu mẫu công khai", () => {
    expect(() => assertBusinessConfig(spec)).not.toThrow();
    const publicSpec = { ...spec, publicForm: { isEnabled: true } };
    expect(pickPublicEntity(publicSpec)).toBeUndefined();
    expect(allowsPublicRelationLookup(publicSpec, "TrainingEnrollment")).toBe(false);
    expect(validatePublicSubmission(publicSpec, "TrainingSession", {}).success).toBe(false);
  });

  it("học viên chỉ đọc buổi học của lớp ghi danh và không đọc bảng ghi danh", async () => {
    expect(await recordAccessScope(spec, appId, "TrainingSession", viewer, "read")).toEqual({
      OR: [{ data: { path: ["class_id"], equals: "class_a" } }],
    });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { appId, entityName: "TrainingEnrollment", data: { path: ["user_id"], equals: "student_1" } },
    }));
    expect(await recordAccessScope(spec, appId, "TrainingClass", viewer, "read")).toEqual({ AND: [{ id: { in: ["class_a"] } }] });
    expect(await recordAccessScope(spec, appId, "TrainingEnrollment", viewer, "read")).toEqual(terminal);
    expect(await recordAccessScope(spec, appId, "TrainingAttendance", viewer, "read")).toMatchObject({
      data: { path: ["student_user"], equals: "student_1" },
      OR: [{ data: { path: ["class_id"], equals: "class_a" } }],
    });
    mocks.findMany.mockResolvedValueOnce([]);
    expect(await recordAccessScope(spec, appId, "TrainingSession", viewer, "read")).toEqual(terminal);
  });

  it("gia sư không được tự cấp quyền hay ghi điểm danh sang lớp khác", async () => {
    await expect(assertGroupRecordWrite(prisma, spec, appId, "TrainingEnrollment", editor)).rejects.toThrow(/Chỉ quản trị viên/);
    await expect(assertGroupRecordWrite(prisma, spec, appId, "TrainingAttendance", editor, { class_id: "class_b" }))
      .rejects.toThrow(/không có quyền/);
    mocks.findFirst.mockResolvedValueOnce(null);
    await expect(assertGroupRecordWrite(prisma, spec, appId, "TrainingAttendance", editor, { class_id: "class_a", session_id: "session_b" }))
      .rejects.toThrow(/cùng nhóm/);
    await expect(assertGroupRecordWrite(prisma, spec, appId, "TrainingEnrollment", { role: "ADMIN", userId: "admin" })).resolves.toBeUndefined();
  });

  it("yêu cầu quyền quản trị viên khi lưu cấu hình", async () => {
    mocks.auth.mockResolvedValue({ authorized: false });
    expect((await saveGroupAccessAction(appId, "TrainingSession", spec.entities[0].groupAccess)).success).toBe(false);
    expect(mocks.auth).toHaveBeenCalledWith(appId, "ADMIN");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
