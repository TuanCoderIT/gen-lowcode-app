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
  transaction: vi.fn(),
  writeFile: vi.fn(),
  mkdir: vi.fn(),
}));

vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.requireAppRole }));
vi.mock("@/server/db/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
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
  submitPublicRecordAction,
  uploadFileAction,
} from "@/server/actions/runtimeActions";
import { stockPostingId } from "@/server/services/stockPosting";

const DENIED = { authorized: false, error: "Bạn không phải thành viên của ứng dụng này và không có quyền truy cập." };
const EDITOR = { authorized: true, role: "EDITOR", userId: "user_1" };

it("public form giữ chỗ qua giao dịch và từ chối lịch chồng giờ kể cả khi khách gửi trạng thái hủy", async () => {
  const booking = {
    resourceField: "room", startField: "start", endField: "end",
    status: { field: "status", initial: "booked", blocking: ["booked"] },
  };
  const input = { room: "r1", start: "2026-12-17T02:00:00.000Z", end: "2026-12-17T03:00:00.000Z", status: "cancelled" };
  mocks.appFindUnique.mockResolvedValue({ spec: {
    appId: "app_booking", appName: "Đặt lịch", publicForm: { isEnabled: true },
    entities: [{ entityName: "Booking", tableName: "bookings", displayName: "Lịch hẹn", booking, fields: [
      { fieldName: "room", label: "Phòng", dataType: "string", component: "Select", required: true,
        options: [{ label: "Phòng 1", value: "r1" }] },
      { fieldName: "start", label: "Bắt đầu", dataType: "date", component: "DatePicker", required: true },
      { fieldName: "end", label: "Kết thúc", dataType: "date", component: "DatePicker", required: true },
      { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select", options: [
        { label: "Đã đặt", value: "booked" }, { label: "Đã hủy", value: "cancelled" },
      ] },
    ] }],
  } });
  mocks.transaction.mockImplementation((work) => work({ appDataRecord: { findMany: mocks.recordFindMany, create: mocks.recordCreate } }));
  mocks.recordFindMany.mockResolvedValueOnce([]).mockResolvedValueOnce([{ data: { ...input, status: "booked", privateNote: "Không trả về dữ liệu này" } }]);
  mocks.recordCreate.mockResolvedValue({ id: "appointment_1" });

  expect(await submitPublicRecordAction("app_booking", "Booking", input)).toEqual({ success: true, id: "appointment_1" });
  expect(mocks.recordCreate).toHaveBeenCalledWith({ data: { appId: "app_booking", entityName: "Booking", data: { ...input, status: "booked" } } });
  expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
  mocks.recordCreate.mockClear();
  expect(await submitPublicRecordAction("app_booking", "Booking", input)).toEqual({
    success: false, error: "Tài nguyên đã có lịch trong khung giờ này. Vui lòng chọn giờ khác.",
  });
  expect(mocks.recordCreate).not.toHaveBeenCalled();
});

it("từ chối sửa hoặc xóa chứng từ đã ghi biến động tồn", async () => {
  const appId = "app_1";
  const entityName = "Sale";
  const id = "sale_1";
  const updatedAt = new Date("2025-08-08T09:30:00.000Z");
  const record = { id, updatedAt, data: { items: [{ id: "row_1", qty: 2 }] } };
  const posted = { id: stockPostingId(appId, entityName, id), data: { actionId: "post" } };
  mocks.requireAppRole.mockResolvedValue(EDITOR);
  mocks.appFindUnique.mockResolvedValue({ spec: {
    appId, appName: "Bán hàng",
    entities: [{ entityName, tableName: "sales", displayName: "Đơn bán", fields: [{
      fieldName: "items", label: "Dòng hàng", dataType: "line_items", component: "LineItems",
      lineItems: { columns: [{ fieldName: "qty", label: "Số lượng", dataType: "number" }] },
    }] }],
  } });
  mocks.recordFindFirst.mockResolvedValueOnce(record).mockResolvedValueOnce(posted)
    .mockResolvedValueOnce(record).mockResolvedValueOnce(posted);

  expect((await updateRecord(id, appId, entityName, { items: [] })).error).toContain("đã chốt tồn kho");
  expect((await deleteRecord(id, appId, entityName)).error).toContain("đã chốt tồn kho");
  expect(mocks.recordUpdateMany).not.toHaveBeenCalled();
  expect(mocks.recordDeleteMany).not.toHaveBeenCalled();
});

it("tính lại tiền từ các dòng và từ chối mặt hàng liên kết không tồn tại khi tạo chứng từ", async () => {
  const spec = {
    appId: "app_1", appName: "Bán hàng",
    entities: [{
      entityName: "Sale", tableName: "sales", displayName: "Đơn bán",
      fields: [{
        fieldName: "items", label: "Dòng hàng", dataType: "line_items", component: "LineItems", required: true,
        lineItems: { columns: [
          { fieldName: "product", label: "Mặt hàng", dataType: "string", required: true,
            relation: { targetEntity: "Product", displayField: "name" } },
          { fieldName: "price", label: "Đơn giá", dataType: "currency", required: true },
        ] },
      }, {
        fieldName: "total", label: "Tổng", dataType: "currency", component: "CurrencyInput",
        formula: { operation: "value", operands: [{ kind: "sum", items: "items", column: "price" }] },
      }],
    }, {
      entityName: "Product", tableName: "products", displayName: "Mặt hàng",
      fields: [{ fieldName: "name", label: "Tên", dataType: "string", component: "TextInput" }],
    }],
  };
  const items = [{ id: "line_1", product: "product_1", price: 25000 }];
  mocks.requireAppRole.mockResolvedValue(EDITOR);
  mocks.appFindUnique.mockResolvedValue({ spec });
  mocks.recordCreate.mockResolvedValue({ id: "sale_1" });
  mocks.recordCount.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
  expect((await createRecord("app_1", "Sale", { items, total: 1 })).success).toBe(true);
  expect(mocks.recordCreate).toHaveBeenCalledWith({ data: expect.objectContaining({
    entityName: "Sale", data: { items, total: 25000 },
  }) });
  mocks.recordCreate.mockClear();
  expect((await createRecord("app_1", "Sale", { items, total: 1 })).error).toContain("liên kết không hợp lệ");
  expect(mocks.recordCreate).not.toHaveBeenCalled();
});

it("lấy giá từ sản phẩm có quyền đọc khi thêm hoặc đổi mặt hàng, giữ đơn giá cũ khi sửa số lượng", async () => {
  const appId = "app_1";
  const entityName = "Sale";
  const spec = {
    appId, appName: "Bán hàng", permissions: { rowLevelSecurity: { enabled: true, editorScope: "own" } },
    entities: [{
      entityName, tableName: "sales", displayName: "Đơn bán",
      fields: [{ fieldName: "items", label: "Dòng hàng", dataType: "line_items", component: "LineItems", required: true,
        lineItems: { columns: [
          { fieldName: "product", label: "Sản phẩm", dataType: "string", required: true,
            relation: { targetEntity: "Product", displayField: "name" } },
          { fieldName: "qty", label: "Số lượng", dataType: "number", required: true },
          { fieldName: "price", label: "Đơn giá", dataType: "currency", required: true,
            valueFrom: { relationColumn: "product", sourceField: "sale_price" } },
          { fieldName: "total", label: "Thành tiền", dataType: "currency",
            formula: { operation: "multiply", operands: [{ kind: "field", field: "qty" }, { kind: "field", field: "price" }] } },
        ] } }],
    }, {
      entityName: "Product", tableName: "products", displayName: "Sản phẩm",
      fields: [
        { fieldName: "name", label: "Tên", dataType: "string", component: "TextInput" },
        { fieldName: "sale_price", label: "Giá bán", dataType: "currency", component: "CurrencyInput" },
      ],
    }],
  };
  const firstLine = { id: "line_1", product: "product_1", qty: 2 };
  const savedLine = { ...firstLine, price: 25000, total: 50000 };
  mocks.requireAppRole.mockResolvedValue(EDITOR);
  mocks.appFindUnique.mockResolvedValue({ spec });
  mocks.recordCount.mockResolvedValue(1);
  mocks.recordFindMany.mockResolvedValueOnce([{ id: "product_1", data: { sale_price: "25000" } }]);

  expect((await createRecord(appId, entityName, { items: [{ ...firstLine, price: 1 }] })).success).toBe(true);
  expect(mocks.recordFindMany).toHaveBeenCalledWith({
    where: { appId, entityName: "Product", id: { in: ["product_1"] }, createdBy: EDITOR.userId },
    select: { id: true, data: true },
  });
  expect(mocks.recordCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ data: { items: [savedLine] } }) });

  const stored = { createdBy: EDITOR.userId, updatedAt: new Date(), data: { items: [savedLine] } };
  mocks.recordUpdateMany.mockResolvedValue({ count: 1 });
  mocks.recordFindMany.mockClear();
  mocks.recordFindFirst.mockResolvedValueOnce(stored).mockResolvedValueOnce(stored).mockResolvedValueOnce(null);
  expect((await updateRecord("sale_1", appId, entityName, { items: [{ ...firstLine, qty: 3, price: 999 }] })).success).toBe(true);
  expect(mocks.recordFindMany).not.toHaveBeenCalled();
  expect(mocks.recordUpdateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({
    data: { items: [{ ...savedLine, qty: 3, total: 75000 }] },
  }) }));

  mocks.recordFindFirst.mockResolvedValueOnce(stored).mockResolvedValueOnce(stored).mockResolvedValueOnce(null);
  mocks.recordFindMany.mockResolvedValueOnce([{ id: "product_2", data: { sale_price: 0 } }]);
  expect((await updateRecord("sale_1", appId, entityName, { items: [{ ...firstLine, product: "product_2" }] })).success).toBe(true);
  expect(mocks.recordUpdateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({
    data: { items: [{ ...firstLine, product: "product_2", price: 0, total: 0 }] },
  }) }));

  mocks.recordFindMany.mockResolvedValueOnce([]);
  mocks.recordCreate.mockClear();
  expect((await createRecord(appId, entityName, { items: [firstLine] })).error).toContain("Không lấy được");
  expect(mocks.recordCreate).not.toHaveBeenCalled();
});

it("giữ trạng thái được quản lý khi sửa bản ghi qua CRUD thông thường", async () => {
  const spec = {
    appId: "app_1", appName: "Đề nghị",
    entities: [{
      entityName: "Request", tableName: "requests", displayName: "Đề nghị",
      fields: [{ fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select",
        options: [{ label: "Chờ", value: "pending" }, { label: "Đã duyệt", value: "approved" }] }],
      business: { actions: [], managedFields: [{ field: "status", initialValue: "pending" }] },
    }],
  };
  const updatedAt = new Date("2025-08-08T09:30:00.000Z");
  mocks.requireAppRole.mockResolvedValue(EDITOR);
  mocks.appFindUnique.mockResolvedValue({ spec });
  mocks.recordFindFirst.mockResolvedValue({ updatedAt, data: { status: "pending" } });
  mocks.recordUpdateMany.mockResolvedValue({ count: 1 });
  expect((await updateRecord("r1", "app_1", "Request", { status: "approved" })).success).toBe(true);
  expect(mocks.recordUpdateMany).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({ updatedAt }),
    data: expect.objectContaining({ data: { status: "pending" } }),
  }));
});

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

  it("từ chối xóa bản ghi khi cấu hình app tắt quyền xóa của biên tập viên", async () => {
    mocks.requireAppRole.mockResolvedValue(EDITOR);
    mocks.appFindUnique.mockResolvedValue({ spec: { ...buildSpec(false), permissions: { editorCanDelete: false } } });

    expect(await deleteRecord("rec_1", "app_1", "HoSo")).toEqual({
      success: false,
      error: "Biên tập viên không có quyền xóa bản ghi trong ứng dụng này.",
    });
    expect(mocks.recordDeleteMany).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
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

describe("Row-Level Security (RLS)", () => {
  const buildRlsSpec = (editorScope: "all" | "own" = "own") => ({
    appId: "app_rls",
    appName: "Cổng Sinh Viên",
    permissions: {
      rowLevelSecurity: {
        enabled: true,
        editorScope,
        viewerScope: "own",
        publicReadEntities: ["MonHoc"],
      },
    },
    entities: [
      {
        entityName: "DiemThi",
        tableName: "diem_thi",
        displayName: "Điểm thi",
        fields: [{ fieldName: "diem", label: "Điểm", dataType: "number", component: "NumberInput" }],
      },
      {
        entityName: "MonHoc",
        tableName: "mon_hoc",
        displayName: "Môn học",
        fields: [{ fieldName: "ten", label: "Tên", dataType: "string", component: "TextInput" }],
      },
    ],
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("VIEWER chỉ được lọc dữ liệu của chính mình khi RLS bật", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "VIEWER", userId: "sv_01" });
    mocks.appFindUnique.mockResolvedValue({ spec: buildRlsSpec() });
    mocks.recordFindMany.mockResolvedValue([]);

    const res = await getRecords("app_rls", "DiemThi");
    expect(res.success).toBe(true);
    expect(mocks.recordFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { appId: "app_rls", entityName: "DiemThi", createdBy: "sv_01" },
      })
    );
  });

  it("VIEWER đọc được toàn bộ các bảng trong publicReadEntities", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "VIEWER", userId: "sv_01" });
    mocks.appFindUnique.mockResolvedValue({ spec: buildRlsSpec() });
    mocks.recordFindMany.mockResolvedValue([]);

    const res = await getRecords("app_rls", "MonHoc");
    expect(res.success).toBe(true);
    expect(mocks.recordFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { appId: "app_rls", entityName: "MonHoc" },
      })
    );
  });

  it("EDITOR có editorScope='own' bị chặn sửa/xóa bản ghi của người khác", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "EDITOR", userId: "sv_01" });
    mocks.appFindUnique.mockResolvedValue({ spec: buildRlsSpec("own") });
    mocks.recordFindFirst.mockResolvedValue({ createdBy: "sv_02" });

    const upd = await updateRecord("rec_1", "app_rls", "DiemThi", { diem: 9 });
    expect(upd.success).toBe(false);
    expect(upd.error).toMatch(/chính mình tạo/);
    expect(mocks.recordUpdateMany).not.toHaveBeenCalled();

    const del = await deleteRecord("rec_1", "app_rls", "DiemThi");
    expect(del.success).toBe(false);
    expect(del.error).toMatch(/chính mình tạo/);
    expect(mocks.recordDeleteMany).not.toHaveBeenCalled();
  });

  it("ADMIN luôn đọc toàn bộ bản ghi kể cả khi RLS bật", async () => {
    mocks.requireAppRole.mockResolvedValue({ authorized: true, role: "ADMIN", userId: "admin_1" });
    mocks.recordFindMany.mockResolvedValue([]);

    const res = await getRecords("app_rls", "DiemThi");
    expect(res.success).toBe(true);
    expect(mocks.recordFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { appId: "app_rls", entityName: "DiemThi" },
      })
    );
  });
});
