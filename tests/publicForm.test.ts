import { describe, expect, it } from "vitest";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { hideAllFieldsFromPublic, validatePublicSubmission } from "@/lib/public-form/publicForm";

const spec = AppSpecSchema.parse({
  appId: "app_test",
  appName: "Kiểm thử",
  entities: [
    {
      entityName: "HocVien",
      tableName: "hoc_vien",
      displayName: "Học viên",
      fields: [
        { fieldName: "ho_ten", label: "Họ tên", dataType: "string", component: "TextInput", required: true, isPublic: true },
        { fieldName: "ngay_sinh", label: "Ngày sinh", dataType: "date", component: "DatePicker", isPublic: true },
        { fieldName: "hoc_phi", label: "Học phí", dataType: "currency", component: "CurrencyInput", isPublic: false },
      ],
    },
  ],
});

const submit = (data: Record<string, unknown>, entityName = "HocVien", current = spec) =>
  validatePublicSubmission(current, entityName, data);

describe("validatePublicSubmission", () => {
  it("loại bỏ trường không công khai gửi trực tiếp lên máy chủ", () => {
    const result = submit({ ho_ten: "An", hoc_phi: 1, truong_la: "x" });
    expect(result).toEqual({ success: true, data: { ho_ten: "An" } });
  });
  it("từ chối khi thiếu trường bắt buộc", () => {
    expect(submit({ ho_ten: "" }).success).toBe(false);
  });
  it("từ chối giá trị sai kiểu", () => {
    expect(submit({ ho_ten: "An", ngay_sinh: "abc" }).success).toBe(false);
  });
  it("từ chối thực thể không tồn tại", () => {
    expect(submit({ ho_ten: "An" }, "__system_audit").success).toBe(false);
  });
  it("từ chối khi biểu mẫu chưa được bật", () => {
    const closed = { ...spec, publicForm: { isEnabled: false } };
    expect(submit({ ho_ten: "An" }, "HocVien", closed).success).toBe(false);
  });
  it("từ chối khi biểu mẫu đã hết hạn", () => {
    const expired = { ...spec, publicForm: { expiresAt: "2000-01-01T00:00:00Z" } };
    expect(submit({ ho_ten: "An" }, "HocVien", expired).success).toBe(false);
  });
});

describe("hideAllFieldsFromPublic", () => {
  it("đặt mọi trường là riêng tư và tắt biểu mẫu cho ứng dụng AI vừa sinh", () => {
    const hidden = hideAllFieldsFromPublic(spec);
    expect(hidden.entities[0].fields.every((field) => field.isPublic === false)).toBe(true);
    expect(hidden.publicForm?.isEnabled).toBe(false);
  });
});
