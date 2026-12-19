import { describe, expect, it } from "vitest";
import { AppSpecSchema, FieldSchema, type FieldSpec } from "@/lib/schemas/appSpecSchema";
import { findBreakingChanges } from "@/lib/schema-evolution/diffAppSpec";
import { prepareCopilotChanges } from "@/lib/schema-evolution/appCopilotChanges";
import { DocumentFieldError, prepareDocumentData, validateDocumentFields } from "@/lib/validation/documentFields";
import { getPublicFields } from "@/lib/public-form/publicForm";

const fields: FieldSpec[] = [
  FieldSchema.parse({
    fieldName: "items", label: "Dòng hàng", dataType: "line_items", component: "LineItems", required: true,
    lineItems: { maxRows: 2, columns: [
      { fieldName: "product", label: "Sản phẩm", dataType: "string", required: true },
      { fieldName: "qty", label: "Số lượng", dataType: "number", required: true, min: 1 },
      { fieldName: "price", label: "Đơn giá", dataType: "currency", required: true, min: 0 },
      { fieldName: "total", label: "Thành tiền", dataType: "currency",
        formula: { operation: "multiply", operands: [{ kind: "field", field: "qty" }, { kind: "field", field: "price" }] } },
    ] },
  }),
  FieldSchema.parse({ fieldName: "discount", label: "Giảm giá", dataType: "currency", component: "CurrencyInput" }),
  FieldSchema.parse({
    fieldName: "total", label: "Tổng tiền", dataType: "currency", component: "CurrencyInput",
    formula: { operation: "subtract", operands: [{ kind: "sum", items: "items", column: "total" }, { kind: "field", field: "discount" }] },
  }),
];

const input = {
  items: [
    { id: "line_1", product: "Tea", qty: "2", price: "20000", total: 1, extra: "ignore" },
    { id: "line_2", product: "Coffee", qty: 1, price: 35000, total: 1 },
  ],
  discount: 5000,
  total: 1,
};
const app = AppSpecSchema.parse({
  appId: "app_sales", appName: "Bán hàng",
  entities: [{ entityName: "Order", tableName: "orders", displayName: "Đơn", fields }],
});

describe("dòng chứng từ và công thức", () => {
  it("tính lại từng dòng và tổng tiền, giữ ID và bỏ dữ liệu ngoài cấu hình", () => {
    expect(validateDocumentFields(app)).toEqual([]);
    expect(prepareDocumentData(fields, input)).toEqual({
      items: [
        { id: "line_1", product: "Tea", qty: 2, price: 20000, total: 40000 },
        { id: "line_2", product: "Coffee", qty: 1, price: 35000, total: 35000 },
      ], discount: 5000, total: 70000,
    });
  });

  it("chặn dòng thiếu, ID trùng và số lượng ngoài giới hạn khi lưu", () => {
    expect(() => prepareDocumentData(fields, {})).toThrow(DocumentFieldError);
    expect(() => prepareDocumentData(fields, { items: [input.items[0], input.items[0]] })).toThrow(/bị lặp/);
    expect(() => prepareDocumentData(fields, { items: [{ ...input.items[0], qty: 0 }] })).toThrow(/ngoài giới hạn/);
    expect(() => prepareDocumentData(fields, { items: [...input.items, { ...input.items[0], id: "line_3" }] })).toThrow(/đến 2 dòng/);
  });

  it("tính lại về mức không giảm giá khi xóa giá trị tùy chọn trong form", () => {
    expect(prepareDocumentData(fields, { ...input, discount: Number.NaN })).toMatchObject({ total: 75000, discount: 0 });
  });

  it("khoanh lỗi chia cho 0 và công thức tham chiếu vòng", () => {
    const broken = structuredClone(fields);
    broken[2].formula = { operation: "divide", operands: [{ kind: "number", value: 1 }, { kind: "number", value: 0 }] };
    expect(() => prepareDocumentData(broken, input)).toThrow(/chia cho 0/);
    expect(prepareDocumentData(broken, input, true).total).toBeUndefined();
    broken[2].formula = { operation: "value", operands: [{ kind: "field", field: "total" }] };
    expect(validateDocumentFields({ ...app, entities: [{ ...app.entities[0], fields: broken }] })).toEqual([expect.stringContaining("tham chiếu vòng")]);
  });

  it("giữ đường ghi cũ và chặn xóa cột đã có dữ liệu khi tinh chỉnh", () => {
    const legacy = [FieldSchema.parse({ fieldName: "label", label: "Tên", dataType: "string", component: "TextInput" })];
    expect(prepareDocumentData(legacy, input)).toBe(input);
    const after = structuredClone(app);
    after.entities[0].fields[0].lineItems!.columns = fields[0].lineItems!.columns.filter((column) => column.fieldName !== "price");
    expect(findBreakingChanges(app, after, [{ entityName: "Order", data: input }])).toEqual([expect.stringContaining("Đơn giá")]);
  });

  it("chỉ cho tự điền từ trường nguồn kiểu số trên bảng liên kết và ẩn bảng dòng khỏi biểu mẫu công khai", () => {
    const updated = structuredClone(app);
    const order = updated.entities[0];
    const columns = order.fields[0].lineItems!.columns;
    columns[0].relation = { targetEntity: "Product", displayField: "name" };
    columns[2].valueFrom = { relationColumn: "product", sourceField: "sale_price" };
    updated.entities.push({ entityName: "Product", tableName: "products", displayName: "Sản phẩm", fields: [
      FieldSchema.parse({ fieldName: "name", label: "Tên", dataType: "string", component: "TextInput" }),
      FieldSchema.parse({ fieldName: "sale_price", label: "Giá bán", dataType: "currency", component: "CurrencyInput" }),
    ] });
    expect(validateDocumentFields(updated)).toEqual([]);
    expect(getPublicFields(order)).not.toContain(order.fields[0]);
    const before = structuredClone(updated);
    delete before.entities[0].fields[0].lineItems!.columns[2].valueFrom;
    const proposal = prepareCopilotChanges(before, [{
      operation: "update_field", entityName: "Order", fieldName: "items",
      changesJson: JSON.stringify({ fieldName: "items", lineItems: order.fields[0].lineItems, isPublic: false }),
    }]);
    expect(proposal.spec.entities[0].fields[0].lineItems?.columns[2].valueFrom).toEqual(columns[2].valueFrom);
    expect(findBreakingChanges(before, proposal.spec, [{ entityName: "Order", data: input }])).toEqual([]);
    columns[2].valueFrom.sourceField = "name";
    expect(validateDocumentFields(updated)).toEqual([expect.stringContaining("Tự điền")]);
  });
});
