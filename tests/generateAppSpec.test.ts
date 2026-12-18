import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { assertBusinessConfig } from "@/server/services/businessRecords";

const mocks = vi.hoisted(() => ({ generateText: vi.fn() }));
vi.mock("ai", () => ({ generateText: mocks.generateText }));

import { appSpecJsonSystemPrompt, generateAppSpecText, parseAppSpecText } from "@/lib/ai/generateAppSpec";

const input = {
  appId: "app_test", appName: "Kiểm thử",
  entities: [{ entityName: "Customer", tableName: "customers", displayName: "Khách hàng", fields: [
    { fieldName: "name", label: "Tên", dataType: "string", component: "TextInput" },
  ] }],
};
const options = () => ({ model: "google/test", prompt: "Tạo ứng dụng", timeoutMs: 60_000 });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("Sinh AppSpec bằng JSON text", () => {
  it("đọc JSON thuần và code fence, áp dụng cùng defaults của runtime", () => {
    const text = JSON.stringify(input);
    expect(parseAppSpecText(text)).toEqual(AppSpecSchema.parse(input));
    expect(parseAppSpecText(`\n\`\`\`json\n${text}\n\`\`\`\n`)).toEqual(AppSpecSchema.parse(input));
  });

  it("từ chối prose, JSON lỗi, nhiều object và metadata sai kiểu", () => {
    for (const text of ["Hello " + JSON.stringify(input), "{", "{} {}", JSON.stringify({ ...input, entities: "bad" })]) {
      expect(() => parseAppSpecText(text)).toThrow();
    }
  });

  it.each(["{", JSON.stringify({ ...input, theme: "invalid" })])("thử lại khi JSON hoặc schema sai mà không gửi response schema: %s", async (badText) => {
    mocks.generateText.mockResolvedValueOnce({ text: badText }).mockResolvedValueOnce({ text: JSON.stringify(input) });
    expect(await generateAppSpecText(options())).toEqual(AppSpecSchema.parse(input));
    expect(mocks.generateText).toHaveBeenCalledTimes(2);
    for (const [request] of mocks.generateText.mock.calls) {
      expect(Object.keys(request).sort()).toEqual(["abortSignal", "maxRetries", "model", "prompt", "providerOptions", "system"]);
      expect(request.system).toContain("appId:string");
      expect(request.providerOptions.google.thinkingConfig.thinkingLevel).toBe("low");
    }
    expect(mocks.generateText.mock.calls[0][0].abortSignal).not.toBe(mocks.generateText.mock.calls[1][0].abortSignal);
    expect(mocks.generateText.mock.calls[1][0].prompt).toContain("previous response failed");
  });

  it("dừng sau hai phản hồi lỗi", async () => {
    mocks.generateText.mockResolvedValue({ text: "{}" });
    await expect(generateAppSpecText(options())).rejects.toThrow("sau hai lần thử");
    expect(mocks.generateText).toHaveBeenCalledTimes(2);
  });

  it.each(["stockAdjustment", "related"] as const)("gửi lỗi semantic %s và JSON cũ cho lượt 2, giữ nguyên tác động liên quan", async (effect) => {
    const valid = AppSpecSchema.parse({
      appId: "app_sales", appName: "Bán hàng tạp hoá",
      entities: [{
        entityName: "Order", tableName: "orders", displayName: "Đơn hàng",
        fields: [
          { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select",
            options: [{ label: "Nháp", value: "draft" }, { label: "Hoàn thành", value: "done" }] },
          { fieldName: "items", label: "Hàng hoá", dataType: "line_items", component: "LineItems",
            lineItems: { columns: [
              { fieldName: "product", label: "Sản phẩm", dataType: "string", relation: { targetEntity: "Product", displayField: "name" } },
              { fieldName: "qty", label: "Số lượng", dataType: "number" },
            ] } },
        ],
        business: { managedFields: [{ field: "status", initialValue: "draft" }], actions: [{
          id: "complete", label: "Hoàn thành & Trừ tồn kho", minimumRole: "EDITOR", allowBatch: false,
          conditions: [{ field: "status", operator: "eq", value: "draft" }],
          updates: [{ field: "status", value: { kind: "literal", value: "done" } }],
          ...(effect === "stockAdjustment"
            ? { stockAdjustment: { itemsField: "items", productColumn: "product", quantityColumn: "qty", stockField: "stock", direction: "decrease" } }
            : { related: { kind: "create", entityName: "Product", values: [{ field: "name", value: { kind: "literal", value: "Mặt hàng" } }] } }),
        }] },
      }, {
        entityName: "Product", tableName: "products", displayName: "Sản phẩm", fields: [
          { fieldName: "name", label: "Tên", dataType: "string", component: "TextInput" },
          { fieldName: "stock", label: "Tồn kho", dataType: "number", component: "NumberInput" },
        ],
      }],
    });
    const invalid = structuredClone(valid);
    invalid.entities[0].business!.actions[0].allowBatch = true;
    // Same strict validator as the server action: the original candidate stays rejected.
    expect(() => assertBusinessConfig(invalid)).toThrow("Hành động hàng loạt chỉ được cập nhật bản ghi đang chọn.");
    mocks.generateText.mockResolvedValueOnce({ text: JSON.stringify(invalid) }).mockResolvedValueOnce({ text: JSON.stringify(valid) });
    const result = await generateAppSpecText({ ...options(), validateSpec: (spec) => { assertBusinessConfig(spec); return spec; } });
    expect(result).toEqual(valid);
    expect(result.entities[0].business!.actions[0][effect]).toEqual(invalid.entities[0].business!.actions[0][effect]);
    expect(mocks.generateText).toHaveBeenCalledTimes(2);
    const retry = mocks.generateText.mock.calls[1][0];
    expect(retry.prompt).toContain('Đơn hàng — "Hoàn thành & Trừ tồn kho": Hành động hàng loạt chỉ được cập nhật bản ghi đang chọn.');
    expect(retry.prompt).toContain(JSON.stringify(invalid));
    expect(console.error).toHaveBeenCalledWith("[AppSpecAI:failure]", expect.objectContaining({ phase: "semantic" }));
  });

  it("không tạo vòng retry semantic riêng vượt giới hạn hai lượt", async () => {
    mocks.generateText.mockResolvedValue({ text: JSON.stringify(input) });
    const validateSpec = vi.fn(() => { throw new Error("Cấu hình nghiệp vụ sai"); });
    await expect(generateAppSpecText({ ...options(), validateSpec })).rejects.toMatchObject({
      message: expect.stringContaining("sau hai lần thử"), cause: expect.objectContaining({ message: "Cấu hình nghiệp vụ sai" }),
    });
    expect(validateSpec).toHaveBeenCalledTimes(2);
    expect(mocks.generateText).toHaveBeenCalledTimes(2);
  });

  it("không retry lỗi API không phải timeout và log nguyên nhân gốc/status", async () => {
    const error = Object.assign(new Error("API failed", { cause: new Error("Upstream") }), { statusCode: 400 });
    mocks.generateText.mockRejectedValue(error);
    await expect(generateAppSpecText(options())).rejects.toThrow("API failed");
    expect(mocks.generateText).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith("[AppSpecAI:failure]", expect.objectContaining({
      model: "google/test", attempt: 1, phase: "request", elapsedMs: expect.any(Number),
      error: expect.objectContaining({ statusCode: 400, cause: { name: "Error", message: "Upstream" } }),
    }));
  });

  it("cấp đủ timeout mới cho lần gọi sau khi lần đầu hết hạn", async () => {
    const first = AbortSignal.abort(new DOMException("Timeout", "TimeoutError"));
    const second = new AbortController().signal;
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValueOnce(first).mockReturnValueOnce(second);
    mocks.generateText.mockImplementationOnce(({ abortSignal }) => Promise.reject(abortSignal.reason))
      .mockResolvedValueOnce({ text: JSON.stringify(input) });
    expect(await generateAppSpecText(options())).toEqual(AppSpecSchema.parse(input));
    expect(timeout.mock.calls).toEqual([[60_000], [60_000]]);
    expect(mocks.generateText.mock.calls[1][0].abortSignal.aborted).toBe(false);
  });

  it("dừng sau hai timeout và giữ nguyên cause", async () => {
    vi.spyOn(AbortSignal, "timeout").mockImplementation(() => AbortSignal.abort(new DOMException("Timeout", "TimeoutError")));
    mocks.generateText.mockImplementation(({ abortSignal }) => Promise.reject(abortSignal.reason));
    await expect(generateAppSpecText(options())).rejects.toMatchObject({
      message: expect.stringContaining("quá thời gian"), cause: expect.objectContaining({ name: "TimeoutError" }),
    });
    expect(mocks.generateText).toHaveBeenCalledTimes(2);
  });

  it("hợp đồng prompt gọn vẫn giữ các trường và enum nâng cao", () => {
    const prompt = appSpecJsonSystemPrompt();
    expect(prompt.length).toBeLessThan(8000);
    for (const field of ["lineItems?", "stockAdjustment?", "groupAccess?", "booking?", '"LineItems"']) {
      expect(prompt).toContain(field);
    }
    expect(prompt).not.toContain('"description":');
    expect(prompt).toContain("set allowBatch:false or omit allowBatch whenever related or stockAdjustment is present");
  });
});
