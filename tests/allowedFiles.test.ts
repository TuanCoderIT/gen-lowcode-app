import { describe, expect, it } from "vitest";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { allowsPublicFileUpload, resolveUploadType } from "@/lib/uploads/allowedFiles";

const buildSpec = (fileIsPublic: boolean, publicForm?: { isEnabled?: boolean; expiresAt?: string }) =>
  AppSpecSchema.parse({
    appId: "app_test",
    appName: "Kiểm thử",
    publicForm,
    entities: [
      {
        entityName: "HoSo",
        tableName: "ho_so",
        displayName: "Hồ sơ",
        fields: [
          { fieldName: "ho_ten", label: "Họ tên", dataType: "string", component: "TextInput", isPublic: true },
          { fieldName: "tep_dinh_kem", label: "Tệp", dataType: "file", component: "FileUpload", isPublic: fileIsPublic },
        ],
      },
    ],
  });

describe("resolveUploadType", () => {
  it("nhận định dạng hợp lệ, không phân biệt hoa thường", () => {
    expect(resolveUploadType("Anh.PNG")).toEqual({ ext: ".png", contentType: "image/png" });
    expect(resolveUploadType("hop-dong.docx")?.ext).toBe(".docx");
  });
  it("từ chối tệp có thể chạy script trong trình duyệt", () => {
    for (const name of ["a.html", "a.htm", "logo.svg", "a.xml", "a.js", "a.exe", "a.php"]) {
      expect(resolveUploadType(name)).toBeNull();
    }
  });
  it("chỉ xét phần mở rộng cuối cùng", () => {
    expect(resolveUploadType("anh.png.html")).toBeNull();
    expect(resolveUploadType("trang.html.png")?.ext).toBe(".png");
  });
  it("từ chối tệp không có phần mở rộng", () => {
    expect(resolveUploadType("README")).toBeNull();
    expect(resolveUploadType(".png")?.ext).toBe(".png");
  });
});

describe("allowsPublicFileUpload", () => {
  it("cho phép khi biểu mẫu mở và có trường tệp công khai", () => {
    expect(allowsPublicFileUpload(buildSpec(true))).toBe(true);
  });
  it("từ chối khi trường tệp không công khai", () => {
    expect(allowsPublicFileUpload(buildSpec(false))).toBe(false);
  });
  it("từ chối khi biểu mẫu đã tắt", () => {
    expect(allowsPublicFileUpload(buildSpec(true, { isEnabled: false }))).toBe(false);
  });
  it("từ chối khi biểu mẫu đã hết hạn", () => {
    const spec = buildSpec(true, { expiresAt: "2020-01-01T00:00:00.000Z" });
    expect(allowsPublicFileUpload(spec)).toBe(false);
  });
});
