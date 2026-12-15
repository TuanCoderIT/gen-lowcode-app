import { describe, expect, it } from "vitest";
import { AppSpecSchema, type AppSpec } from "@/lib/schemas/appSpecSchema";
import { applyRefinePolicy, findBreakingChanges } from "@/lib/schema-evolution/diffAppSpec";

type Field = Record<string, unknown>;
const text = (fieldName: string, extra: Field = {}): Field => ({
  fieldName,
  label: fieldName,
  dataType: "string",
  component: "TextInput",
  ...extra,
});
const make = (fields: Field[], entityName = "HocVien"): AppSpec =>
  AppSpecSchema.parse({
    appId: "app_test",
    appName: "Kiểm thử",
    entities: [{ entityName, tableName: "t", displayName: "Học viên", fields }],
  });

const records = [{ entityName: "HocVien", data: { ho_ten: "An", diem: "giỏi", lop: "a" } }];
const options = [{ label: "A", value: "a" }, { label: "B", value: "b" }];
const base = make([text("ho_ten"), text("diem"), text("lop", { component: "Select", options }), text("ghi_chu")]);
const keep = base.entities[0].fields as unknown as Field[];

const check = (fields: Field[], entityName?: string) =>
  findBreakingChanges(base, make(fields, entityName), records);

describe("findBreakingChanges", () => {
  it("chấp nhận thay đổi chỉ bổ sung trường", () => {
    expect(check([...keep, text("ngay_sinh")])).toEqual([]);
  });
  it("phát hiện xóa trường đang có dữ liệu", () => {
    expect(check(keep.filter((f) => f.fieldName !== "ho_ten"))).toHaveLength(1);
  });
  it("phát hiện đổi tên trường (xóa tên cũ, thêm tên mới)", () => {
    expect(check([text("full_name"), ...keep.slice(1)])).toHaveLength(1);
  });
  it("cho phép xóa trường chưa có dữ liệu", () => {
    expect(check(keep.filter((f) => f.fieldName !== "ghi_chu"))).toEqual([]);
  });
  it("phát hiện đổi kiểu không tương thích", () => {
    const changed = keep.map((f) => (f.fieldName === "diem" ? text("diem", { dataType: "number", component: "NumberInput" }) : f));
    expect(check(changed)).toHaveLength(1);
  });
  it("cho phép đổi văn bản ngắn thành đoạn văn", () => {
    const changed = keep.map((f) => (f.fieldName === "ho_ten" ? text("ho_ten", { dataType: "textarea", component: "Textarea" }) : f));
    expect(check(changed)).toEqual([]);
  });
  it("phát hiện bỏ lựa chọn đang được bản ghi sử dụng", () => {
    const changed = keep.map((f) => (f.fieldName === "lop" ? text("lop", { component: "Select", options: [options[1]] }) : f));
    expect(check(changed)).toHaveLength(1);
  });
  it("phát hiện xóa hoặc đổi tên thực thể đang có dữ liệu", () => {
    expect(check(keep, "SinhVien")).toHaveLength(1);
  });
});

describe("applyRefinePolicy", () => {
  it("giữ cờ công khai cũ và đặt trường mới là riêng tư", () => {
    const before = make([text("ho_ten", { isPublic: true }), text("luong", { isPublic: false })]);
    const after = make([text("ho_ten", { isPublic: false }), text("luong", { isPublic: true }), text("sdt")]);
    const flags = applyRefinePolicy(before, after).entities[0].fields.map((f) => f.isPublic);
    expect(flags).toEqual([true, false, false]);
  });

  it("cho phép AI thu hẹp quyền riêng tư khi gắn isInternalOnly hoặc tắt publicForm", () => {
    const before = make([text("ho_ten", { isPublic: true }), text("hoc_phi", { isPublic: true })]);
    before.publicForm = { isEnabled: true };
    const after = make([
      text("ho_ten", { isPublic: true }),
      text("hoc_phi", { isInternalOnly: true, isPublic: false }),
    ]);
    after.publicForm = { isEnabled: false };

    const result = applyRefinePolicy(before, after);
    expect(result.publicForm?.isEnabled).toBe(false);
    expect(result.entities[0].fields.map((f) => f.isPublic)).toEqual([true, false]);
  });
});
