import { describe, expect, it } from "vitest";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { validateAndNormalizeSemanticSpec } from "@/lib/schema-evolution/validateSemanticSpec";

describe("validateAndNormalizeSemanticSpec", () => {
  it("hạ kanban về table khi không có trường Select trạng thái (2-8 options)", () => {
    const spec = AppSpecSchema.parse({
      appId: "app_catalog",
      appName: "Danh mục",
      savedViews: {
        defaultView: "kanban",
        items: [
          {
            viewId: "v1",
            name: "Kanban",
            entityName: "Product",
            filter: "",
            sort: [],
            viewMode: "kanban",
          },
        ],
      },
      entities: [
        {
          entityName: "Product",
          tableName: "products",
          displayName: "Sản phẩm",
          fields: [
            { fieldName: "name", label: "Tên", dataType: "string", component: "TextInput" },
            { fieldName: "price", label: "Giá", dataType: "currency", component: "TextInput" },
          ],
        },
      ],
    });

    const result = validateAndNormalizeSemanticSpec(spec);
    expect(result.spec.savedViews?.defaultView).toBe("table");
    expect(result.spec.savedViews?.items[0]?.viewMode).toBe("table");
    expect(result.spec.entities[0]?.fields[1]?.component).toBe("CurrencyInput");
    expect(result.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it("giữ nguyên kanban khi có trường Select hợp lệ", () => {
    const spec = AppSpecSchema.parse({
      appId: "app_tasks",
      appName: "Công việc",
      savedViews: { defaultView: "kanban", items: [] },
      entities: [
        {
          entityName: "Task",
          tableName: "tasks",
          displayName: "Công việc",
          fields: [
            { fieldName: "title", label: "Tiêu đề", dataType: "string", component: "TextInput" },
            {
              fieldName: "status",
              label: "Trạng thái",
              dataType: "string",
              component: "Select",
              options: [
                { label: "Mới", value: "new" },
                { label: "Đang làm", value: "doing" },
                { label: "Xong", value: "done" },
              ],
            },
          ],
        },
      ],
    });

    const result = validateAndNormalizeSemanticSpec(spec);
    expect(result.spec.savedViews?.defaultView).toBe("kanban");
    expect(result.warnings).toHaveLength(0);
  });

  it("gỡ relation, visibleWhen và workflow không hợp lệ", () => {
    const spec = AppSpecSchema.parse({
      appId: "app_broken_refs",
      appName: "Kiểm tra",
      workflow: {
        statusField: "missing_status",
        transitions: [{ from: "a", to: "b" }],
      },
      entities: [
        {
          entityName: "Order",
          tableName: "orders",
          displayName: "Đơn hàng",
          fields: [
            {
              fieldName: "customer_id",
              label: "Khách hàng",
              dataType: "string",
              component: "Select",
              relation: { targetEntity: "MissingEntity", displayField: "name" },
            },
            {
              fieldName: "note",
              label: "Ghi chú",
              dataType: "string",
              component: "TextInput",
              visibleWhen: { fieldName: "non_existent", operator: "equals", value: "x" },
            },
          ],
        },
      ],
    });

    const result = validateAndNormalizeSemanticSpec(spec);
    expect(result.spec.workflow).toBeUndefined();
    expect(result.spec.entities[0]?.fields[0]?.relation).toBeUndefined();
    expect(result.spec.entities[0]?.fields[1]?.visibleWhen).toBeUndefined();
    expect(result.warnings.length).toBe(3);
  });
});

