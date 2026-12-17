import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  transaction: vi.fn(),
  spec: vi.fn(),
  find: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
}));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.auth }));
vi.mock("@/server/db/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { validateBusinessRules } from "@/lib/workflow/businessRules";
import { runBusinessAction, runBusinessActionBatch, saveBusinessRulesAction } from "@/server/actions/businessActions";
import { stockPostingId } from "@/server/services/stockPosting";

const spec = AppSpecSchema.parse({
  appId: "app_mua", appName: "Mua hàng",
  entities: [{
    entityName: "Request", tableName: "requests", displayName: "Đề nghị",
    fields: [
      { fieldName: "status", label: "Trạng thái", component: "Select", dataType: "string", required: true,
        options: [{ label: "Chờ", value: "pending" }, { label: "Duyệt", value: "approved" }] },
      { fieldName: "total", label: "Số tiền", component: "CurrencyInput", dataType: "currency" },
      { fieldName: "assignee", label: "Phụ trách", component: "TextInput", dataType: "string" },
    ],
    business: {
      managedFields: [{ field: "status", initialValue: "pending" }],
      access: { assignmentField: "assignee", editors: "assigned", viewers: "assigned" },
      actions: [{
        id: "approve", label: "Duyệt đề nghị", minimumRole: "EDITOR",
        conditions: [{ field: "status", operator: "eq", value: "pending" }, { field: "total", operator: "lte", value: 5000000 }],
        updates: [{ field: "status", value: { kind: "literal", value: "approved" } }],
        related: { kind: "create", entityName: "Purchase", values: [
          { field: "request", value: { kind: "recordId" } },
          { field: "total", value: { kind: "calculate", field: "total", operator: "multiply", operand: 2 } },
        ] },
      }],
    },
  }, {
    entityName: "Purchase", tableName: "purchase", displayName: "Phiếu mua",
    fields: [
      { fieldName: "total", label: "Số tiền", component: "CurrencyInput", dataType: "currency" },
      { fieldName: "request", label: "Đề nghị nguồn", component: "Select", dataType: "string",
        relation: { targetEntity: "Request", displayField: "status" } },
    ],
  }],
});
const updatedAt = new Date("2025-08-08T09:30:00.000Z");
const run = () => runBusinessAction("app_mua", "Request", "req_1", "approve", updatedAt.toISOString());

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ authorized: true, role: "EDITOR", userId: "editor" });
  mocks.spec.mockResolvedValue({ spec });
  mocks.update.mockResolvedValue({ count: 1 });
  mocks.create.mockResolvedValue({ id: "purchase_1" });
  mocks.transaction.mockImplementation((work) => work({
    appDefinition: { findUnique: mocks.spec },
    appDataRecord: { findFirst: mocks.find, findMany: mocks.findMany, count: mocks.count, updateMany: mocks.update, create: mocks.create },
  }));
  mocks.find.mockResolvedValueOnce({ updatedAt, data: { status: "pending", total: 5000000, assignee: "editor" } })
    .mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "req_1" });
});

const salesSpec = AppSpecSchema.parse({
  appId: "app_sales", appName: "Bán hàng",
  entities: [{
    entityName: "Sale", tableName: "sales", displayName: "Đơn bán",
    fields: [
      { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select", required: true,
        options: [{ label: "Nháp", value: "draft" }, { label: "Đã chốt", value: "posted" }] },
      { fieldName: "items", label: "Dòng hàng", dataType: "line_items", component: "LineItems", required: true,
        lineItems: { columns: [
          { fieldName: "product", label: "Mặt hàng", dataType: "string", required: true, relation: { targetEntity: "Product", displayField: "name" } },
          { fieldName: "qty", label: "Số lượng", dataType: "number", required: true, min: 1 },
        ] } },
    ],
    business: {
      managedFields: [{ field: "status", initialValue: "draft" }],
      actions: [{
        id: "post", label: "Chốt đơn", minimumRole: "EDITOR",
        conditions: [{ field: "status", operator: "eq", value: "draft" }],
        updates: [{ field: "status", value: { kind: "literal", value: "posted" } }],
        stockAdjustment: { itemsField: "items", productColumn: "product", quantityColumn: "qty", stockField: "stock", direction: "decrease" },
      }],
    },
  }, {
    entityName: "Product", tableName: "products", displayName: "Mặt hàng",
    fields: [
      { fieldName: "name", label: "Tên", dataType: "string", component: "TextInput", required: true },
      { fieldName: "stock", label: "Tồn kho", dataType: "number", component: "NumberInput" },
    ],
  }],
});
const runSale = (version = updatedAt.toISOString()) => runBusinessAction("app_sales", "Sale", "doc_1", "post", version);
const items = [
  { id: "l1", product: "a", qty: 2 },
  { id: "l2", product: "a", qty: 1 },
  { id: "l3", product: "b", qty: 2 },
];

describe("chốt chứng từ có nhiều dòng hàng", () => {
  beforeEach(() => {
    mocks.spec.mockResolvedValue({ spec: structuredClone(salesSpec) });
    mocks.find.mockReset().mockResolvedValueOnce({ updatedAt, data: { status: "draft", items } }).mockResolvedValue(null);
    mocks.count.mockResolvedValue(2);
    mocks.findMany.mockResolvedValue([
      { id: "a", updatedAt, data: { name: "Trà", stock: 8 } },
      { id: "b", updatedAt, data: { name: "Cà phê", stock: 2 } },
    ]);
  });

  it("gộp mã hàng trùng và cập nhật tồn cùng trạng thái trong một giao dịch", async () => {
    expect(await runSale()).toEqual({ success: true });
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
    expect(mocks.update).toHaveBeenCalledTimes(3);
    expect(mocks.update).toHaveBeenNthCalledWith(1, expect.objectContaining({
      where: expect.objectContaining({ appId: "app_sales", entityName: "Product", id: "a", updatedAt }),
      data: expect.objectContaining({ data: { name: "Trà", stock: 5 } }),
    }));
    expect(mocks.update).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: expect.objectContaining({ id: "b", updatedAt }),
      data: expect.objectContaining({ data: { name: "Cà phê", stock: 0 } }),
    }));
    expect(mocks.update).toHaveBeenNthCalledWith(3, expect.objectContaining({
      where: expect.objectContaining({ entityName: "Sale", id: "doc_1", updatedAt }),
      data: expect.objectContaining({ data: { status: "posted", items } }),
    }));
    expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      id: stockPostingId("app_sales", "Sale", "doc_1"),
      data: expect.objectContaining({ stockChanges: [
        { productId: "a", quantity: 3, before: 8, after: 5 },
        { productId: "b", quantity: 2, before: 2, after: 0 },
      ] }),
    }) });
  });

  it("dừng toàn bộ chứng từ nếu một mặt hàng hết tồn", async () => {
    mocks.findMany.mockResolvedValue([
      { id: "a", updatedAt, data: { name: "Trà", stock: 8 } },
      { id: "b", updatedAt, data: { name: "Cà phê", stock: 1 } },
    ]);
    expect((await runSale()).error).toContain("Không đủ tồn kho cho");
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("yêu cầu trạng thái được quản lý khi cấu hình hành động chốt", () => {
    const unsafe = structuredClone(salesSpec);
    unsafe.entities[0].business!.managedFields = [];
    expect(validateBusinessRules(unsafe)).toEqual([expect.stringContaining("trạng thái ban đầu")]);
  });

  it("không chốt đơn nếu phiên bản tồn vừa thay đổi", async () => {
    mocks.update.mockResolvedValueOnce({ count: 0 });
    expect((await runSale()).error).toContain("Tồn kho vừa thay đổi");
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("đọc lại tồn khi PostgreSQL yêu cầu thử lại giao dịch", async () => {
    mocks.transaction.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError("conflict", {
      code: "P2034", clientVersion: Prisma.prismaVersion.client,
    }));
    expect(await runSale()).toEqual({ success: true });
    expect(mocks.transaction).toHaveBeenCalledTimes(2);
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it("không trừ tồn lần hai sau khi tải lại chứng từ đã chốt", async () => {
    mocks.find.mockReset()
      .mockResolvedValueOnce({ updatedAt, data: { status: "posted", items } })
      .mockResolvedValueOnce({ id: stockPostingId("app_sales", "Sale", "doc_1"), data: { actionId: "post" } });
    expect(await runSale(new Date(updatedAt.getTime() + 1).toISOString())).toEqual({ success: true });
    expect(mocks.findMany).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("cộng tồn khi chốt phiếu nhập và chặn nếu không có quyền cập nhật tất cả mặt hàng", async () => {
    const receipt = structuredClone(salesSpec);
    receipt.entities[0].business!.actions[0].stockAdjustment!.direction = "increase";
    mocks.spec.mockResolvedValue({ spec: receipt });
    expect(await runSale()).toEqual({ success: true });
    expect(mocks.update.mock.calls[0][0].data.data.stock).toBe(11);
    mocks.update.mockClear();
    mocks.find.mockResolvedValueOnce({ updatedAt, data: { status: "draft", items } });
    mocks.findMany.mockResolvedValue([{ id: "a", updatedAt, data: { name: "Trà", stock: 8 } }]);
    expect((await runSale()).error).toContain("ngoài phạm vi");
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

describe("hành động nghiệp vụ", () => {
  it("đọc AppSpec cũ và kiểm tra tham chiếu của cấu hình mới", () => {
    const legacy = AppSpecSchema.parse({ ...spec, entities: spec.entities.map((entity) => ({ ...entity, business: undefined })) });
    expect(legacy.entities[0].business).toBeUndefined();
    expect(validateBusinessRules(legacy)).toEqual([]);
    const invalid = structuredClone(spec);
    invalid.entities[0].business!.actions[0].updates[0].field = "missing";
    expect(validateBusinessRules(invalid)[0]).toContain("missing");
  });

  it("từ chối người ngoài và yêu cầu ADMIN để lưu cấu hình", async () => {
    mocks.auth.mockResolvedValue({ authorized: false, error: "Từ chối" });
    expect((await run()).success).toBe(false);
    expect((await saveBusinessRulesAction("app_mua", "Request", {})).success).toBe(false);
    expect(mocks.auth).toHaveBeenLastCalledWith("app_mua", "ADMIN");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("chuyển trạng thái, tính tiền và ghi phiếu liên kết trong cùng giao dịch", async () => {
    expect(await run()).toEqual({ success: true });
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ updatedAt, data: { path: ["assignee"], equals: "editor" } }),
      data: expect.objectContaining({ data: expect.objectContaining({ status: "approved" }) }),
    }));
    expect(mocks.create).toHaveBeenNthCalledWith(1, { data: expect.objectContaining({
      entityName: "Purchase", data: { request: "req_1", total: 10000000 },
    }) });
    expect(mocks.create).toHaveBeenNthCalledWith(2, { data: expect.objectContaining({
      entityName: "__system_audit", data: expect.objectContaining({ actionId: "approve", relatedRecordId: "purchase_1" }),
    }) });
  });

  it("dừng trước khi ghi nếu bản ghi không thuộc phạm vi phân công", async () => {
    mocks.find.mockReset().mockResolvedValue(null);
    expect((await run()).error).toContain("không có quyền");
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("dừng trước khi ghi nếu số tiền vượt ngưỡng", async () => {
    mocks.find.mockReset().mockResolvedValueOnce({ updatedAt, data: { status: "pending", total: 5000001 } }).mockResolvedValueOnce(null);
    expect((await run()).error).toContain("điều kiện");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("nhận lại cùng yêu cầu mà không tạo phiếu lần hai", async () => {
    mocks.find.mockReset().mockResolvedValueOnce({ updatedAt: new Date(updatedAt.getTime() + 1), data: { status: "approved" } })
      .mockResolvedValueOnce({ id: "audit_1" });
    expect(await run()).toEqual({ success: true });
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("từ chối bản ghi đã được sửa giữa lúc mở bảng và lúc bấm nút", async () => {
    mocks.find.mockReset().mockResolvedValueOnce({ updatedAt: new Date(updatedAt.getTime() + 1), data: { status: "pending" } })
      .mockResolvedValueOnce(null);
    expect((await run()).error).toContain("đã thay đổi");
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

describe("chạy hành động hàng loạt", () => {
  const targets = [{ id: "req_1", expectedVersion: updatedAt.toISOString() }, { id: "req_2", expectedVersion: updatedAt.toISOString() }];
  it("kiểm tra quyền, trạng thái và phiên bản riêng từng dòng", async () => {
    const batchSpec = structuredClone(spec);
    const action = batchSpec.entities[0].business!.actions[0];
    delete action.related;
    action.allowBatch = true;
    mocks.spec.mockResolvedValue({ spec: batchSpec });
    mocks.find.mockReset().mockImplementation(({ where }) => {
      if (where.entityName === "__system_audit") return null;
      return {
        updatedAt: where.id === "req_1" ? updatedAt : new Date(updatedAt.getTime() + 1),
        data: { status: "pending", total: 100, assignee: "editor" },
      };
    });
    const result = await runBusinessActionBatch("app_1", "Request", "approve", targets);
    expect(result).toEqual({ success: true, results: [
      { id: "req_1", success: true },
      { id: "req_2", success: false, error: expect.stringContaining("đã thay đổi") },
    ] });
    expect(mocks.auth).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledTimes(1);
  });

  it("từ chối hàng loạt nếu chưa bật hành động hoặc tài khoản không có quyền", async () => {
    const result = await runBusinessActionBatch("app_1", "Request", "approve", targets);
    expect(result.results).toEqual(targets.map(({ id }) => ({ id, success: false, error: expect.stringContaining("chưa được bật") })));
    expect(mocks.update).not.toHaveBeenCalled();
    mocks.auth.mockResolvedValueOnce({ authorized: false });
    await expect(runBusinessActionBatch("app_1", "Request", "approve", targets)).resolves.toMatchObject({ success: false });
  });
});
