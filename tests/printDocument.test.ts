import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), app: vi.fn(), record: vi.fn(), related: vi.fn(),
  transaction: vi.fn(), writeSpec: vi.fn(), snapshot: vi.fn(),
}));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.auth }));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    appDefinition: { findUnique: mocks.app },
    appDataRecord: { findFirst: mocks.record, findMany: mocks.related },
    $transaction: mocks.transaction,
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { loadPrintDocument } from "@/server/services/printDocument";
import { savePrintTemplateAction } from "@/server/actions/printTemplateActions";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { getPrintTemplate, validatePrintTemplate } from "@/lib/print/printTemplate";

const spec = AppSpecSchema.parse({
  appId: "app_sales", appName: "Cửa hàng",
  permissions: { rowLevelSecurity: { enabled: true, viewerScope: "own" } },
  entities: [{
    entityName: "Sale", tableName: "sales", displayName: "Phiếu bán",
    fields: [
      { fieldName: "code", label: "Mã phiếu", dataType: "string", component: "TextInput" },
      { fieldName: "internal", label: "Nội bộ", dataType: "string", component: "TextInput", isInternalOnly: true },
      { fieldName: "items", label: "Dòng hàng", dataType: "line_items", component: "LineItems",
        lineItems: { columns: [
          { fieldName: "product", label: "Mặt hàng", dataType: "string", relation: { targetEntity: "Product", displayField: "name" } },
          { fieldName: "qty", label: "SL", dataType: "number" },
        ] } },
      { fieldName: "total", label: "Tổng tiền", dataType: "currency", component: "CurrencyInput",
        formula: { operation: "value", operands: [{ kind: "number", value: 25000 }] } },
    ],
  }, {
    entityName: "Product", tableName: "products", displayName: "Mặt hàng",
    fields: [{ fieldName: "name", label: "Tên", dataType: "string", component: "TextInput" }],
  }],
});
const actor = { authorized: true, role: "VIEWER", userId: "staff_1" };
const load = () => loadPrintDocument("app_sales", "Sale", "sale_1");
const template = { enabled: true, title: "Phiếu bán tại quầy", paper: "receipt80" as const,
  headerFields: ["code"], lineItems: { field: "items", columns: ["qty"] }, totalFields: ["total"] };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue(actor);
  mocks.app.mockResolvedValue({ spec });
  mocks.record.mockResolvedValue({ data: {
    code: "S-01", internal: "Nội dung riêng",
    items: [{ id: "r1", product: "p1", qty: 2 }, { id: "r2", product: "p2", qty: 1 }],
    total: 25000,
  } });
  mocks.related.mockResolvedValue([{ id: "p1", data: { name: "Trà" } }]);
  mocks.transaction.mockImplementation((callback) => callback({
    appDefinition: { findUnique: mocks.app, update: mocks.writeSpec },
    appDataRecord: { create: mocks.snapshot },
  }));
});

describe("mẫu in chứng từ", () => {
  it("tự có bản in cho bảng dòng và chỉ lấy chứng từ, mặt hàng trong phạm vi quyền", async () => {
    const document = await load();
    expect(document).toMatchObject({
      title: "Phiếu bán", columns: ["Mặt hàng", "SL"], rows: [["Trà", "2"], ["—", "1"]],
      header: [{ label: "Mã phiếu", value: "S-01" }],
      totals: [{ label: "Tổng tiền", value: expect.stringContaining("25.000") }],
    });
    expect(mocks.record).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "sale_1", appId: "app_sales", entityName: "Sale", createdBy: "staff_1" },
    }));
    expect(mocks.related).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: { in: ["p1", "p2"] }, appId: "app_sales", entityName: "Product", createdBy: "staff_1" },
    }));
  });

  it("từ chối truy cập bản in với người ngoài hoặc khi bản ghi ngoài phạm vi", async () => {
    mocks.auth.mockResolvedValueOnce({ authorized: false });
    expect(await load()).toBeNull();
    expect(mocks.app).not.toHaveBeenCalled();
    mocks.record.mockResolvedValueOnce(null);
    expect(await load()).toBeNull();
    expect(mocks.related).not.toHaveBeenCalled();
  });

  it("bảng cũ giữ cấu hình tùy chọn và kiểm tra cột in, kể cả khi tắt", async () => {
    expect(getPrintTemplate(spec.entities[1])).toBeUndefined();
    expect(validatePrintTemplate(spec.entities[0], { ...template, lineItems: { field: "items", columns: ["missing"] } })).toContain("không hợp lệ");
    mocks.app.mockResolvedValueOnce({ spec: {
      ...spec, entities: [{ ...spec.entities[0], printTemplate: { ...template, enabled: false } }, spec.entities[1]],
    } });
    expect(await load()).toBeNull();
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("chỉ cho quản trị viên lưu và ghi snapshot AppSpec", async () => {
    mocks.auth.mockResolvedValueOnce({ authorized: false });
    expect((await savePrintTemplateAction("app_sales", "Sale", template)).success).toBe(false);
    expect(mocks.auth).toHaveBeenCalledWith("app_sales", "ADMIN");
    expect(mocks.transaction).not.toHaveBeenCalled();

    mocks.auth.mockResolvedValueOnce({ authorized: true, role: "ADMIN", userId: "admin" });
    expect(await savePrintTemplateAction("app_sales", "Sale", template)).toEqual({ success: true });
    expect(mocks.writeSpec).toHaveBeenCalledWith(expect.objectContaining({
      data: { spec: expect.objectContaining({ entities: [expect.objectContaining({ printTemplate: template }), spec.entities[1]] }) },
    }));
    expect(mocks.snapshot).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ entityName: "__spec_history" }) }));
  });
});
