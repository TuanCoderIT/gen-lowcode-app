import type { BookingConfig, EntitySpec, PublicSlotConfig } from "@/lib/schemas/appSpecSchema";

export type BookingSlot = { resource: string; start: string; end: string; status?: string };
export type TimeSlot = Pick<BookingSlot, "start" | "end">;
export const DEFAULT_PUBLIC_SLOTS: PublicSlotConfig = {
  weekdays: [1, 2, 3, 4, 5], opensAt: "09:00", closesAt: "18:00", durationMinutes: 60, bookingDays: 30,
};
const synchronizedFormats = new Map<string, Intl.DateTimeFormat>();

export function wallTime(value: Date, timezone: string) {
  let format = synchronizedFormats.get(timezone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    synchronizedFormats.set(timezone, format);
  }
  const parts = Object.fromEntries(format.formatToParts(value).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function wallTimeToIso(value: string, timezone: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return;
  const wallMs = Date.parse(`${value}:00Z`);
  if (!Number.isFinite(wallMs) || new Date(wallMs).toISOString().slice(0, 16) !== value) return;
  const offsets = [-36, 0, 36].map((hours) => {
    const sample = wallMs + hours * 3_600_000;
    return Date.parse(`${wallTime(new Date(sample), timezone)}:00Z`) - sample;
  });
  const matches = [...new Set(offsets)].map((offset) => new Date(wallMs - offset))
    .filter((date) => wallTime(date, timezone) === value);
  return matches.sort((left, right) => left.getTime() - right.getTime())[0]?.toISOString();
}

export function toBookingIso(value: unknown) {
  const date = value instanceof Date ? value
    : typeof value === "string" && /^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d{2}:\d{2}))?$/.test(value) ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}

export function readBookingSlot(config: BookingConfig, data: Record<string, unknown>): BookingSlot | undefined {
  const resource = data[config.resourceField];
  const start = toBookingIso(data[config.startField]);
  const end = toBookingIso(data[config.endField]);
  if (typeof resource !== "string" || !resource.trim() || !start || !end || start >= end) return;
  const status = config.status ? data[config.status.field] ?? config.status.initial : undefined;
  return { resource, start, end, status: typeof status === "string" ? status : undefined };
}

export function bookingBlocks(config: BookingConfig, slot: BookingSlot) {
  return !config.status || config.status.blocking.includes(slot.status ?? config.status.initial);
}

export function overlaps(a: Pick<BookingSlot, "start" | "end">, b: Pick<BookingSlot, "start" | "end">) {
  return a.start < b.end && b.start < a.end;
}

function minutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

const clock = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

export function publicDateBounds(timezone: string, bookingDays: number, now = new Date()) {
  const min = wallTime(now, timezone).slice(0, 10);
  const last = new Date(`${min}T00:00Z`);
  last.setUTCDate(last.getUTCDate() + bookingDays - 1);
  return { min, max: last.toISOString().slice(0, 10) };
}

export function publicSlotCandidates(config: PublicSlotConfig, day: string, timezone: string, now = new Date()): TimeSlot[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  const date = new Date(`${day}T00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return [];
  const bounds = publicDateBounds(timezone, config.bookingDays, now);
  if (day < bounds.min || day > bounds.max || !config.weekdays.includes(date.getUTCDay() || 7)) return [];
  const duration = config.durationMinutes;
  const closes = minutes(config.closesAt);
  const slots: TimeSlot[] = [];
  for (let minute = minutes(config.opensAt); minute + duration <= closes; minute += duration) {
    const start = wallTimeToIso(`${day}T${clock(minute)}`, timezone);
    const end = wallTimeToIso(`${day}T${clock(minute + duration)}`, timezone);
    if (start && end && Date.parse(start) >= now.getTime() && Date.parse(end) - Date.parse(start) === duration * 60_000) {
      slots.push({ start, end });
    }
  }
  return slots;
}

export function validateBookingConfig(entity: EntitySpec, config: BookingConfig, entities: EntitySpec[], timezone: string) {
  const fields = new Map(entity.fields.map((field) => [field.fieldName, field]));
  const resource = fields.get(config.resourceField);
  if (resource?.dataType !== "string" || resource.formula || resource.visibleWhen || (
    !resource.relation && (resource.component !== "Select" || !resource.options?.length)
  )) return "Tài nguyên phải là một trường liên kết hoặc danh sách lựa chọn.";
  if (resource.relation && (!entities.some((item) => item.entityName === resource.relation?.targetEntity)
    || resource.relation.targetEntity.startsWith("__"))) return "Bảng liên kết tài nguyên không hợp lệ.";
  if (config.startField === config.endField || [config.startField, config.endField].some((name) =>
    fields.get(name)?.dataType !== "date" || !!fields.get(name)?.visibleWhen)) return "Chọn hai trường ngày riêng biệt cho giờ bắt đầu và kết thúc.";
  if (config.titleField && fields.get(config.titleField)?.dataType !== "string") return "Tiêu đề lịch phải là một trường văn bản.";
  if (config.publicSlots) {
    const { opensAt, closesAt, durationMinutes, weekdays } = config.publicSlots;
    if (minutes(closesAt) - minutes(opensAt) < durationMinutes || new Set(weekdays).size !== weekdays.length) {
      return "Chọn các ngày làm việc khác nhau và một khoảng mở cửa đủ cho ít nhất một khung hẹn.";
    }
  }
  if (config.status) {
    const { field, initial, blocking } = config.status;
    const status = fields.get(field);
    const allowed = status?.options?.map((item) => item.value) ?? [];
    if (field === config.resourceField || status?.component !== "Select" || status.relation || status.visibleWhen ||
      !blocking.includes(initial) || blocking.some((value) => !allowed.includes(value))) {
      return "Chọn trạng thái ban đầu và các trạng thái giữ chỗ hợp lệ. Trạng thái ban đầu phải giữ chỗ.";
    }
    const managed = entity.business?.managedFields.find((item) => item.field === field);
    if (managed && managed.initialValue !== initial) return "Trạng thái ban đầu phải trùng với giá trị ban đầu trong Hành động nghiệp vụ.";
  }
  try { wallTime(new Date(0), timezone); } catch { return "Múi giờ của ứng dụng không hợp lệ."; }
}
