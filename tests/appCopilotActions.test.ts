import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import type { CopilotApproval } from "@/lib/schemas/appCopilotSchema";

const mocks = vi.hoisted(() => ({
  requireAppRole: vi.fn(),
  generateObject: vi.fn(),
  findApp: vi.fn(),
  updateApp: vi.fn(),
  findRecords: vi.fn(),
  createRecord: vi.fn(),
  transaction: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.requireAppRole }));
vi.mock("@/server/security/rateLimiter", () => ({ checkAiRateLimit: () => null }));
vi.mock("ai", () => ({ generateObject: mocks.generateObject }));
vi.mock("@ai-sdk/google", () => ({ createGoogleGenerativeAI: () => () => ({}) }));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    appDefinition: { findUnique: mocks.findApp },
  },
}));

import { applyAppCopilotChangeAction, sendAppCopilotMessageAction } from "@/server/actions/appCopilotActions";

const appId = "app_test";
const updatedAt = new Date("2026-12-17T08:00:00Z");
const options = [
  { label: "Có mặt", value: "present" },
  { label: "Đi trễ", value: "late" },
  { label: "Vắng có phép", value: "excused" },
  { label: "Vắng không phép", value: "absent" },
];
const spec = AppSpecSchema.parse({
  appId,
  appName: "Trung tâm gia sư",
  theme: "violet",
  publicForm: { isEnabled: false },
  entities: [{
    entityName: "Attendance", tableName: "attendance", displayName: "Điểm danh",
    fields: [
      { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select", options, isPublic: false },
      { fieldName: "note", label: "Ghi chú", dataType: "textarea", component: "Textarea" },
    ],
  }],
});
const approval: CopilotApproval = {
  baseUpdatedAt: updatedAt.toISOString(),
  operations: [{
    operation: "rename_options", entityName: "Attendance", fieldName: "status",
    changesJson: JSON.stringify({ present: "Đi học", late: "Đi muộn", excused: "Nghỉ phép" }),
  }],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "mock-key");
  mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "ADMIN", userId: "u_admin" });
  mocks.findApp.mockResolvedValue({ spec, updatedAt });
  mocks.findRecords.mockResolvedValue([{ entityName: "Attendance", data: { status: "absent" } }]);
  mocks.transaction.mockImplementation((work) => work({
    appDefinition: { findUnique: mocks.findApp, update: mocks.updateApp },
    appDataRecord: { findMany: mocks.findRecords, create: mocks.createRecord },
  }));
});

afterEach(() => vi.unstubAllEnvs());

describe("Copilot nâng cấp ứng dụng", () => {
  it("xem trước và thêm bảng nhập hàng khi AI gửi thiếu hoặc sai tên component ở trường mới", async () => {
    const intakeOperation = {
      operation: "add_entity",
      changesJson: JSON.stringify({
        entityName: "PurchaseReceipt", tableName: "purchase_receipts", displayName: "Phiếu nhập hàng",
        fields: [
          { fieldName: "receipt_code", label: "Số phiếu", dataType: "string", component: "TextInput" },
          { fieldName: "received_on", label: "Ngày nhập", dataType: "date" },
          { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Dropdown",
            options: [{ label: "Nháp", value: "draft" }, { label: "Đã nhập", value: "received" }] },
          { fieldName: "items", label: "Danh sách hàng nhập", dataType: "line_items", component: "TableInput",
            lineItems: { columns: [
              { fieldName: "item_name", label: "Mặt hàng", dataType: "string", required: true },
              { fieldName: "quantity", label: "Số lượng", dataType: "number", required: true, min: 1 },
            ] } },
        ],
      }),
    };
    mocks.generateObject.mockResolvedValue({ object: {
      mode: "propose_refine", message: "Xem đề xuất", quickReplies: [],
      proposedChange: { title: "Thêm phiếu nhập", summary: "Tạo bảng mới", operations: [intakeOperation] },
    } });

    const proposal = await sendAppCopilotMessageAction(appId, [], "Thêm bảng nhập hàng");
    expect(proposal.success).toBe(true);
    expect(proposal.data?.proposedChange?.preview[0]).toContain("Thêm bảng Phiếu nhập hàng");
    expect(mocks.updateApp).not.toHaveBeenCalled();

    expect(await applyAppCopilotChangeAction(appId, proposal.data?.proposedChange?.approval)).toEqual({ success: true });
    const saved = AppSpecSchema.parse(mocks.updateApp.mock.calls[0][0].data.spec);
    expect(saved.entities[0]).toEqual(spec.entities[0]);
    expect(saved.entities[1].fields.map(({ component }) => component)).toEqual(["TextInput", "DatePicker", "Select", "LineItems"]);
    expect(saved.entities[1].fields[3].lineItems?.columns).toHaveLength(2);
  });

  it("xem trước nhãn và áp dụng đúng thay đổi mà chỉ gọi Gemini một lần", async () => {
    mocks.generateObject.mockResolvedValue({ object: {
      mode: "propose_refine", message: "Đã cập nhật", quickReplies: [],
      proposedChange: { title: "Đổi nhãn điểm danh", summary: "Đổi ba nhãn", operations: approval.operations },
    } });
    const proposal = await sendAppCopilotMessageAction(appId, [], "Đổi nhãn trạng thái điểm danh");
    expect(proposal.success).toBe(true);
    expect(proposal.data?.message).not.toContain("Đã cập nhật");
    expect(proposal.data?.proposedChange?.preview[0]).toContain("Đi học (present)");
    expect(mocks.updateApp).not.toHaveBeenCalled();

    expect(await applyAppCopilotChangeAction(appId, proposal.data?.proposedChange?.approval)).toEqual({ success: true });
    expect(mocks.generateObject).toHaveBeenCalledTimes(1);
    const saved = mocks.updateApp.mock.calls[0][0].data.spec;
    const expected = structuredClone(spec);
    expected.entities[0].fields[0].options = [
      { label: "Đi học", value: "present" },
      { label: "Đi muộn", value: "late" },
      { label: "Nghỉ phép", value: "excused" },
      options[3],
    ];
    expect(saved).toEqual(expected);
    expect(mocks.createRecord.mock.calls.map(([record]) => record.data.entityName)).toEqual(["__spec_history", "__system_audit"]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/app/${appId}`);
  });

  it("từ chối quyền VIEWER trước khi đọc hoặc ghi cấu hình", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: false, role: "VIEWER", error: "Yêu cầu quyền ADMIN." });
    expect(await applyAppCopilotChangeAction(appId, approval)).toEqual({ success: false, error: "Yêu cầu quyền ADMIN." });
    expect(mocks.requireAppRole).toHaveBeenCalledWith(appId, "ADMIN");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("từ chối đề xuất dựa trên cấu hình đã thay đổi", async () => {
    mocks.findApp.mockResolvedValue({ spec, updatedAt: new Date("2026-12-18T08:00:00Z") });
    const result = await applyAppCopilotChangeAction(appId, approval);
    expect(result.error).toContain("vừa thay đổi");
    expect(mocks.updateApp).not.toHaveBeenCalled();
  });

  it("chặn việc bỏ trạng thái đang được sử dụng trong bản ghi cũ", async () => {
    const result = await applyAppCopilotChangeAction(appId, {
      ...approval,
      operations: [{ ...approval.operations[0], operation: "update_field", changesJson: JSON.stringify({ options: options.slice(0, 3) }) }],
    });
    expect(result.error).toContain("“absent”");
    expect(mocks.updateApp).not.toHaveBeenCalled();
    expect(mocks.createRecord).not.toHaveBeenCalled();
  });

  it("giữ trường mới ở chế độ riêng tư và từ chối đổi mã trường cũ", async () => {
    const result = await applyAppCopilotChangeAction(appId, {
      ...approval,
      operations: [{ operation: "add_field", entityName: "Attendance", changesJson: JSON.stringify({
        fieldName: "signature", label: "Chữ ký", component: "SignaturePad", dataType: "signature", isPublic: true,
      }) }],
    });
    expect(result.success).toBe(true);
    expect(mocks.updateApp.mock.calls[0][0].data.spec.entities[0].fields[2]).toMatchObject({ fieldName: "signature", isPublic: false });
    mocks.updateApp.mockClear();
    const rejected = await applyAppCopilotChangeAction(appId, {
      ...approval,
      operations: [{ ...approval.operations[0], operation: "update_field", changesJson: '{"fieldName":"new_status"}' }],
    });
    expect(rejected).toEqual({ success: false, error: "Không thể đổi mã của trường “Trạng thái”. Hãy giữ mã “status”." });
    expect(mocks.updateApp).not.toHaveBeenCalled();
  });

  it("cập nhật giao diện, thêm bảng và giữ mọi cấu hình ngoài đề xuất", async () => {
    const result = await applyAppCopilotChangeAction(appId, {
      ...approval,
      operations: [
        { operation: "update_app", changesJson: '{"theme":"rose"}' },
        { operation: "add_entity", changesJson: JSON.stringify({
          entityName: "Class", tableName: "classes", displayName: "Lớp",
          fields: [{ fieldName: "name", label: "Tên lớp", dataType: "string", component: "TextInput" }],
        }) },
        { operation: "update_entity", entityName: "Class", changesJson: '{"displayName":"Lớp học"}' },
      ],
    });
    expect(result.success).toBe(true);
    const saved = mocks.updateApp.mock.calls[0][0].data.spec;
    expect(saved.theme).toBe("rose");
    expect(saved.publicForm).toEqual(spec.publicForm);
    expect(saved.entities[0]).toEqual(spec.entities[0]);
    expect(saved.entities[1]).toMatchObject({ entityName: "Class", displayName: "Lớp học", fields: [{ isPublic: false }] });
    expect(mocks.generateObject).not.toHaveBeenCalled();
  });
});
