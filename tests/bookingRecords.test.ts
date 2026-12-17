import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), app: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), createMany: vi.fn(), transaction: vi.fn(),
}));
vi.mock("@/server/security/rbac", () => ({ requireAppRole: mocks.auth }));
vi.mock("@/server/db/prisma", () => ({ prisma: {
  appDefinition: { findUnique: mocks.app },
  appDataRecord: { findFirst: mocks.findFirst, findMany: mocks.findMany, createMany: mocks.createMany },
  $transaction: mocks.transaction,
} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/security/clientIp", () => ({ getClientIp: vi.fn(async () => "test_ip") }));

import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { DEFAULT_PUBLIC_SLOTS, publicSlotCandidates, wallTime, wallTimeToIso } from "@/lib/booking/booking";
import { assertBookingAvailable, assertPublicBookingSlot, createManyBookingAware, withBookingTransaction } from "@/server/services/bookingRecords";
import { getBookingCalendarAction, getPublicBookingSlotsAction, saveBookingAction } from "@/server/actions/bookingActions";

const spec = AppSpecSchema.parse({
  appId: "app_booking", appName: "Đặt lịch",
  permissions: { rowLevelSecurity: { enabled: true, viewerScope: "own" } },
  entities: [{
    entityName: "Appointment", tableName: "appointments", displayName: "Lịch hẹn",
    fields: [
      { fieldName: "name", label: "Tên khách", dataType: "string", component: "TextInput" },
      { fieldName: "resource", label: "Phòng", dataType: "string", component: "Select",
        options: [{ label: "Phòng 1", value: "r1" }, { label: "Phòng 2", value: "r2" }] },
      { fieldName: "start", label: "Bắt đầu", dataType: "date", component: "DatePicker" },
      { fieldName: "end", label: "Kết thúc", dataType: "date", component: "DatePicker" },
      { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select", options: [
        { label: "Đã đặt", value: "booked" }, { label: "Đã hủy", value: "cancelled" },
      ] },
    ],
    booking: { resourceField: "resource", startField: "start", endField: "end", titleField: "name",
      status: { field: "status", initial: "booked", blocking: ["booked"] } },
  }],
});
const entity = spec.entities[0];
const slot = { resource: "r1", start: "2026-12-17T02:00:00.000Z", end: "2026-12-17T03:00:00.000Z" };
const db = { appDataRecord: { findFirst: mocks.findFirst, findMany: mocks.findMany, createMany: mocks.createMany } } as unknown as Prisma.TransactionClient;
const check = (data = slot, excludeId?: string) => assertBookingAvailable(db, spec.appId, entity, { ...data }, excludeId);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.transaction.mockImplementation((callback) => callback(db));
  mocks.app.mockResolvedValue({ spec });
  mocks.auth.mockResolvedValue({ authorized: true, role: "VIEWER", userId: "viewer_1" });
  mocks.findMany.mockResolvedValue([]);
  mocks.createMany.mockResolvedValue({ count: 1 });
});

afterEach(() => { vi.useRealTimers(); });

describe("đặt lịch theo tài nguyên", () => {
  it("dùng múi giờ của ứng dụng và phát hiện giờ địa phương không tồn tại", () => {
    expect(wallTimeToIso("2026-12-17T09:00", "Asia/Ho_Chi_Minh")).toBe(slot.start);
    expect(wallTime(new Date(slot.start), "Asia/Ho_Chi_Minh")).toBe("2026-12-17T09:00");
    expect(wallTimeToIso("2026-03-08T02:30", "America/New_York")).toBeUndefined();
  });

  it("chặn lịch chồng giờ nhưng cho phép lịch kế tiếp sát nhau hoặc lịch đã hủy", async () => {
    mocks.findMany.mockResolvedValueOnce([{ data: { ...slot, status: "booked" } }])
      .mockResolvedValueOnce([{ data: { ...slot, status: "cancelled" } }, {
        data: { ...slot, start: slot.end, end: "2026-12-17T04:00:00Z", status: "booked" },
      }]);
    await expect(check()).rejects.toThrow("đã có lịch");
    await expect(check()).resolves.toBeUndefined();
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { appId: spec.appId, entityName: "Appointment", data: { path: ["resource"], equals: "r1" } },
    }));
  });

  it("loại trừ chính bản ghi khi đổi lịch và từ chối khoảng giờ sai", async () => {
    await check(slot, "appt_1");
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: { not: "appt_1" } }),
    }));
    await expect(check({ ...slot, end: slot.start })).rejects.toThrow("giờ kết thúc");
  });

  it("thử lại giao dịch rồi kiểm tra xung đột từ lịch vừa được giữ", async () => {
    mocks.transaction.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError("conflict", {
      code: "P2034", clientVersion: Prisma.prismaVersion.client,
    }));
    mocks.findMany.mockResolvedValueOnce([{ data: slot }]);
    await expect(withBookingTransaction(entity, (tx) => assertBookingAvailable(tx, spec.appId, entity, { ...slot }))).rejects.toThrow("đã có lịch");
    expect(mocks.transaction).toHaveBeenCalledTimes(2);
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
  });

  it("kiểm tra các dòng nhập trong cùng giao dịch, kể cả xung đột trong một file", async () => {
    mocks.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([{ data: { ...slot, status: "booked" } }]);
    const row = { appId: spec.appId, entityName: entity.entityName, data: slot };
    await expect(createManyBookingAware(spec.appId, entity, [row, row])).rejects.toThrow("đã có lịch");
    expect(mocks.createMany).toHaveBeenCalledTimes(1);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
  });

  it("chặn người ngoài xem lịch, chặn tài khoản xem lưu cấu hình và lọc lịch theo quyền bản ghi", async () => {
    mocks.auth.mockResolvedValueOnce({ authorized: false }).mockResolvedValueOnce({ authorized: false });
    expect((await getBookingCalendarAction(spec.appId, entity.entityName, slot.start, slot.end)).success).toBe(false);
    expect((await saveBookingAction(spec.appId, entity.entityName, entity.booking)).success).toBe(false);
    expect(mocks.auth).toHaveBeenLastCalledWith(spec.appId, "ADMIN");
    expect(mocks.app).not.toHaveBeenCalled();

    mocks.findMany.mockResolvedValue([{ id: "a1", data: { ...slot, name: "Lan" } }, {
      id: "a2", data: { ...slot, start: "2026-12-18T02:00Z", end: "2026-12-18T03:00Z" },
    }]);
    expect(await getBookingCalendarAction(spec.appId, entity.entityName, slot.start, slot.end)).toEqual({
      success: true, entries: [{ ...slot, status: "booked", id: "a1", title: "Lan", resourceLabel: "Phòng 1" }],
    });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { appId: spec.appId, entityName: entity.entityName, createdBy: "viewer_1" },
    }));
  });
});

describe("giờ trống của biểu mẫu công khai", () => {
  const day = "2026-12-17";
  const timezone = "Asia/Ho_Chi_Minh";
  const hours = { ...DEFAULT_PUBLIC_SLOTS, opensAt: "09:00", closesAt: "12:00", bookingDays: 7 };
  const now = new Date("2026-12-17T01:30:00Z");
  const publicEntity = { ...entity, booking: { ...entity.booking!, publicSlots: hours } };

  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(now); });

  it("chỉ sinh các lượt đủ thời lượng trong ngày mở cửa và giới hạn ngày nhận lịch", () => {
    expect(publicSlotCandidates(hours, day, timezone, now)).toEqual([
      { start: "2026-12-17T02:00:00.000Z", end: "2026-12-17T03:00:00.000Z" },
      { start: "2026-12-17T03:00:00.000Z", end: "2026-12-17T04:00:00.000Z" },
      { start: "2026-12-17T04:00:00.000Z", end: "2026-12-17T05:00:00.000Z" },
    ]);
    expect(publicSlotCandidates(hours, "2026-12-19", timezone, now)).toEqual([]);
    expect(publicSlotCandidates(hours, "2026-12-24", timezone, now)).toEqual([]);
    expect(publicSlotCandidates(hours, day, timezone, new Date("2026-12-17T03:01:00Z"))).toHaveLength(1);
  });

  it("chỉ trả khung còn trống, bỏ qua lịch hủy và giữ kín dữ liệu đặt lịch", async () => {
    mocks.app.mockResolvedValue({ spec: { ...spec, publicForm: { isEnabled: true }, entities: [publicEntity] } });
    mocks.findMany.mockResolvedValue([
      { data: { ...slot, status: "booked", name: "Tên riêng của khách" } },
      { data: { ...slot, start: "2026-12-17T03:00:00Z", end: "2026-12-17T04:00:00Z", status: "cancelled" } },
    ]);
    expect(await getPublicBookingSlotsAction(spec.appId, entity.entityName, "r1", day)).toEqual({
      success: true, slots: [
        { start: "2026-12-17T03:00:00.000Z", end: "2026-12-17T04:00:00.000Z" },
        { start: "2026-12-17T04:00:00.000Z", end: "2026-12-17T05:00:00.000Z" },
      ],
    });
    expect(mocks.auth).not.toHaveBeenCalled();
  });

  it("chặn tra cứu khi biểu mẫu đã đóng hoặc hết hạn", async () => {
    mocks.app.mockResolvedValueOnce({ spec: { ...spec, publicForm: { isEnabled: false }, entities: [publicEntity] } })
      .mockResolvedValueOnce({ spec: { ...spec, publicForm: { isEnabled: true, expiresAt: "2026-12-16T23:00:00Z" }, entities: [publicEntity] } });
    expect((await getPublicBookingSlotsAction(spec.appId, entity.entityName, "r1", day)).success).toBe(false);
    expect((await getPublicBookingSlotsAction(spec.appId, entity.entityName, "r1", day)).success).toBe(false);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("từ chối yêu cầu giả mốc giờ hoặc thời lượng nhưng giữ tương thích app chưa bật khung giờ", () => {
    expect(() => assertPublicBookingSlot(publicEntity, timezone, slot)).not.toThrow();
    expect(() => assertPublicBookingSlot(publicEntity, timezone, { ...slot, end: "2026-12-17T02:30:00Z" })).toThrow("Vui lòng chọn lại");
    expect(() => assertPublicBookingSlot(entity, timezone, { ...slot, end: "2026-12-17T02:30:00Z" })).not.toThrow();
  });
});
