import { describe, expect, it } from "vitest";
import { FieldSchema } from "@/lib/schemas/appSpecSchema";
import { buildRuntimeZodSchema } from "@/lib/validation/buildRuntimeZod";

type Input = Record<string, unknown>;
const field = (extra: Input) =>
  FieldSchema.parse({ fieldName: "f", label: "Trường", dataType: "string", component: "TextInput", ...extra });
const ok = (extra: Input, value: unknown) =>
  buildRuntimeZodSchema([field(extra)]).safeParse({ f: value }).success;

const options = [{ label: "A", value: "a" }, { label: "B", value: "b" }];
const kinds: Array<[string, Input, unknown, unknown]> = [
  ["văn bản", {}, "xin chào", 12],
  ["số", { dataType: "number", component: "NumberInput" }, "12", "abc"],
  ["tiền tệ", { dataType: "currency", component: "CurrencyInput" }, "1.500.000", "abc"],
  ["ngày", { dataType: "date", component: "DatePicker" }, "2026-11-29", "không phải ngày"],
  ["email", { component: "EmailInput" }, "an@example.com", "an@"],
  ["điện thoại", { dataType: "phone", component: "PhoneInput" }, "0901234567", "123"],
  ["chọn một", { component: "Select", options }, "a", "z"],
  ["chọn nhiều", { dataType: "multiselect", component: "MultiSelect", options }, ["a", "b"], ["z"]],
  ["đánh giá sao", { dataType: "rating", component: "Rating" }, 4, 9],
];

describe.each(kinds)("kiểu %s", (_name, extra, valid, invalid) => {
  it("nhận giá trị hợp lệ", () => expect(ok({ ...extra, required: true }, valid)).toBe(true));
  it("từ chối giá trị sai", () => expect(ok({ ...extra, required: true }, invalid)).toBe(false));
  it("cho phép bỏ trống khi không bắt buộc", () => {
    const empty = extra.component === "MultiSelect" ? [] : "";
    expect(ok({ ...extra, required: false }, empty)).toBe(true);
    expect(ok({ ...extra, required: false }, undefined)).toBe(true);
  });
  it("từ chối bỏ trống khi bắt buộc", () => {
    const empty = extra.component === "MultiSelect" ? [] : "";
    expect(ok({ ...extra, required: true }, empty)).toBe(false);
  });
});

describe("ràng buộc mở rộng", () => {
  it("áp dụng min/max cho trường số", () => {
    const extra = { dataType: "number", component: "NumberInput", required: true, validation: { min: 1, max: 10 } };
    expect(ok(extra, 5)).toBe(true);
    expect(ok(extra, 0)).toBe(false);
    expect(ok(extra, 11)).toBe(false);
  });
  it("áp dụng pattern cho chuỗi", () => {
    const extra = { required: true, validation: { pattern: "^HV[0-9]+$" } };
    expect(ok(extra, "HV01")).toBe(true);
    expect(ok(extra, "XX")).toBe(false);
  });
  it("chỉ bắt buộc trường có điều kiện khi trường đó hiển thị", () => {
    const schema = buildRuntimeZodSchema([
      field({ fieldName: "loai" }),
      field({ fieldName: "ghi_chu", required: true, visibleWhen: { fieldName: "loai", operator: "equals", value: "khac" } }),
    ]);
    expect(schema.safeParse({ loai: "thuong", ghi_chu: "" }).success).toBe(true);
    expect(schema.safeParse({ loai: "khac", ghi_chu: "" }).success).toBe(false);
  });
});

describe("thông báo lỗi", () => {
  const cases: Array<[string, Input]> = [
    ["văn bản", {}],
    ["chọn một", { component: "Select", options }],
    ["chọn nhiều", { dataType: "multiselect", component: "MultiSelect", options }],
    ["email", { component: "EmailInput" }],
    ["điện thoại", { dataType: "phone", component: "PhoneInput" }],
    ["chữ ký", { dataType: "signature", component: "SignaturePad" }],
    ["tệp", { dataType: "file", component: "FileUpload" }],
  ];
  it.each(cases)("%s bắt buộc bỏ trống báo bằng tiếng Việt", (_name, extra) => {
    const result = buildRuntimeZodSchema([field({ ...extra, required: true })]).safeParse({});
    expect(result.error?.issues[0]?.message).toBe("Trường là bắt buộc");
  });
});
