import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAppRole: vi.fn(),
  appFindUnique: vi.fn(),
  recordFindMany: vi.fn(),
  recordFindFirst: vi.fn(),
  recordCreate: vi.fn(),
  recordUpdateMany: vi.fn(),
  recordDeleteMany: vi.fn(),
  recordCount: vi.fn(),
  writeFile: vi.fn(),
  mkdir: vi.fn(),
}));

vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.requireAppRole }));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    appDefinition: { findUnique: mocks.appFindUnique },
    appDataRecord: {
      findMany: mocks.recordFindMany,
      findFirst: mocks.recordFindFirst,
      create: mocks.recordCreate,
      updateMany: mocks.recordUpdateMany,
      deleteMany: mocks.recordDeleteMany,
      count: mocks.recordCount,
    },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/security/clientIp", () => ({ getClientIp: vi.fn(async () => `10.0.0.${Math.random()}`) }));
vi.mock("@/server/services/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock("@/server/services/triggerWebhook", () => ({ triggerAppWebhook: vi.fn() }));
vi.mock("fs/promises", () => ({ writeFile: mocks.writeFile, mkdir: mocks.mkdir }));

import {
  createRecord,
  deleteRecord,
  getRecords,
  updateRecord,
  uploadFileAction,
} from "@/server/actions/runtimeActions";

const DENIED = { authorized: false, error: "Bạn không phải thành viên của ứng dụng này và không có quyền truy cập." };
const EDITOR = { authorized: true, role: "EDITOR", userId: "user_1" };

const buildSpec = (fileIsPublic: boolean, publicFormEnabled = true) => ({
  appId: "app_1",
  appName: "Kiểm thử",
  publicForm: { isEnabled: publicFormEnabled },
  entities: [
    {
      entityName: "KhachHang",
      tableName: "khach_hang",
      displayName: "Khách hàng",
      fields: [{ fieldName: "ten", label: "Tên", dataType: "string", component: "TextInput", isPublic: false }],
    },
    {
      entityName: "HoSo",
      tableName: "ho_so",
      displayName: "Hồ sơ",
      fields: [
        { fieldName: "ho_ten", label: "Họ tên", dataType: "string", component: "TextInput", isPublic: true },
        {
          fieldName: "khach_hang",
          label: "Khách hàng",
          dataType: "string",
          component: "Select",
          isPublic: true,
          relation: { targetEntity: "KhachHang", displayField: "ten" },
        },
        { fieldName: "tep", label: "Tệp", dataType: "file", component: "FileUpload", isPublic: fileIsPublic },
      ],
    },
  ],
});

const uploadForm = (fileName: string, appId: string | null = "app_1") => {
  const formData = new FormData();
  formData.append("file", new File(["noi dung"], fileName, { type: "text/html" }));
  if (appId !== null) formData.append("appId", appId);
  return formData;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("VERCEL", "");
  mocks.appFindUnique.mockResolvedValue({ spec: buildSpec(false) });
  mocks.recordCreate.mockResolvedValue({ id: "rec_new" });
});

describe("CRUD bản ghi", () => {
  it("không cho ghi trực tiếp vào thực thể hệ thống", async () => {
    mocks.requireAppRole.mockResolvedValue(EDITOR);
    expect((await createRecord("app_1", "__system_audit", { x: 1 })).success).toBe(false);
    expect((await updateRecord("rec_1", "app_1", "__spec_history", { x: 1 })).success).toBe(false);
    expect((await deleteRecord("rec_1", "app_1", "__system_audit")).success).toBe(false);
    expect(mocks.recordCreate).not.toHaveBeenCalled();
    expect(mocks.recordUpdateMany).not.toHaveBeenCalled();
    expect(mocks.recordDeleteMany).not.toHaveBeenCalled();
  });

  it("từ chối người không đủ quyền và không chạm vào cơ sở dữ liệu", async () => {
    mocks.requireAppRole.mockResolvedValue(DENIED);
    const results = [
      await createRecord("app_1", "HoSo", { ho_ten: "An" }),
      await updateRecord("rec_1", "app_1", "HoSo", { ho_ten: "An" }),
      await deleteRecord("rec_1", "app_1", "HoSo"),
    ];
    for (const result of results) {
      expect(result).toEqual({ success: false, error: DENIED.error });
    }
    expect(mocks.requireAppRole).toHaveBeenCalledWith("app_1", "EDITOR");
    expect(mocks.recordCreate).not.toHaveBeenCalled();
    expect(mocks.recordUpdateMany).not.toHaveBeenCalled();
    expect(mocks.recordDeleteMany).not.toHaveBeenCalled();
  });

  it("chỉ sửa/xóa bản ghi thuộc đúng app và thực thể (chống sửa chéo app)", async () => {
    mocks.requireAppRole.mockResolvedValue(EDITOR);
    mocks.recordCount.mockResolvedValue(0);
    await updateRecord("rec_1", "app_1", "HoSo", { ho_ten: "An" });
    await deleteRecord("rec_1", "app_1", "HoSo");
    expect(mocks.recordUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "rec_1", appId: "app_1", entityName: "HoSo" } })
    );
    expect(mocks.recordDeleteMany).toHaveBeenCalledWith({
      where: { id: "rec_1", appId: "app_1", entityName: "HoSo" },
    });
  });

  it("ghi nhật ký kèm người tạo khi tạo bản ghi thành công", async () => {
    mocks.requireAppRole.mockResolvedValue(EDITOR);
    const result = await createRecord("app_1", "HoSo", { ho_ten: "An" });
    expect(result).toEqual({ success: true, id: "rec_new" });
    expect(mocks.recordCreate).toHaveBeenNthCalledWith(1, {
      data: expect.objectContaining({ appId: "app_1", entityName: "HoSo", createdBy: "user_1" }),
    });
    expect(mocks.recordCreate).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({ entityName: "__system_audit" }),
    });
  });
});

describe("getRecords", () => {
  it("từ chối người ngoài khi không có biểu mẫu công khai trỏ tới thực thể", async () => {
    mocks.requireAppRole.mockResolvedValue(DENIED);
    mocks.appFindUnique.mockResolvedValue({ spec: buildSpec(false, false) });
    expect(await getRecords("app_1", "KhachHang")).toEqual({ success: false, error: DENIED.error });
    expect(mocks.recordFindMany).not.toHaveBeenCalled();
  });

  it("người ngoài chỉ nhận cột hiển thị của thực thể được liên kết công khai, có giới hạn số dòng", async () => {
    mocks.requireAppRole.mockResolvedValue(DENIED);
    mocks.recordFindMany.mockResolvedValue([
      { id: "kh_1", appId: "app_1", entityName: "KhachHang", data: { ten: "An", so_dien_thoai: "0900" }, createdAt: new Date(), updatedAt: new Date() },
    ]);
    const result = await getRecords("app_1", "KhachHang");
    expect(result.success).toBe(true);
    expect(result.data?.[0].data).toEqual({ ten: "An" });
    expect(mocks.recordFindMany).toHaveBeenCalledWith(expect.objectContaining({ take: 1000 }));
  });

  it("không cho đọc thực thể hệ thống", async () => {
    expect((await getRecords("app_1", "__system_audit")).success).toBe(false);
    expect(mocks.requireAppRole).not.toHaveBeenCalled();
  });

  it("giới hạn pageSize tối đa 200", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "VIEWER", userId: "user_1" });
    mocks.recordCount.mockResolvedValue(0);
    mocks.recordFindMany.mockResolvedValue([]);
    await getRecords("app_1", "HoSo", { page: 1, pageSize: 100000 });
    expect(mocks.recordFindMany).toHaveBeenCalledWith(expect.objectContaining({ take: 200 }));
  });
});

describe("uploadFileAction", () => {
  it("yêu cầu appId", async () => {
    const result = await uploadFileAction(uploadForm("anh.png", null));
    expect(result.success).toBe(false);
    expect(mocks.requireAppRole).not.toHaveBeenCalled();
  });

  it("từ chối người ngoài khi biểu mẫu công khai không có trường tệp công khai", async () => {
    mocks.requireAppRole.mockResolvedValue(DENIED);
    const result = await uploadFileAction(uploadForm("anh.png"));
    expect(result).toEqual({ success: false, error: DENIED.error });
    expect(mocks.writeFile).not.toHaveBeenCalled();
  });

  it("cho người ngoài tải lên khi biểu mẫu công khai có trường tệp công khai", async () => {
    mocks.requireAppRole.mockResolvedValue(DENIED);
    mocks.appFindUnique.mockResolvedValue({ spec: buildSpec(true) });
    const result = await uploadFileAction(uploadForm("anh.png"));
    expect(result).toMatchObject({ success: true, type: "image/png" });
    expect(mocks.writeFile).toHaveBeenCalledOnce();
  });

  it("từ chối tệp HTML/SVG kể cả với thành viên có quyền", async () => {
    mocks.requireAppRole.mockResolvedValue(EDITOR);
    for (const name of ["trang.html", "logo.svg"]) {
      const result = await uploadFileAction(uploadForm(name));
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/không được hỗ trợ/);
    }
    expect(mocks.writeFile).not.toHaveBeenCalled();
  });

  it("trên Vercel thiếu Supabase thì báo lỗi rõ ràng, không ghi ra ổ đĩa", async () => {
    vi.stubEnv("VERCEL", "1");
    mocks.requireAppRole.mockResolvedValue(EDITOR);
    const result = await uploadFileAction(uploadForm("anh.png"));
    expect(result).toEqual({
      success: false,
      error: "Máy chủ chưa cấu hình kho lưu trữ tệp. Vui lòng liên hệ quản trị viên.",
    });
    expect(mocks.writeFile).not.toHaveBeenCalled();
  });

  it("dùng Content-Type theo phần mở rộng, bỏ qua giá trị trình duyệt gửi", async () => {
    mocks.requireAppRole.mockResolvedValue(EDITOR);
    const result = await uploadFileAction(uploadForm("bao-cao.pdf"));
    expect(result).toMatchObject({ success: true, type: "application/pdf" });
    expect(result.url).toMatch(/^\/uploads\/.+_bao-cao\.pdf$/);
  });
});
