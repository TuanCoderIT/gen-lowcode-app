import { Prisma } from "@prisma/client";
import type { AppSpec, BookingConfig, EntitySpec } from "@/lib/schemas/appSpecSchema";
import { bookingBlocks, overlaps, publicSlotCandidates, readBookingSlot, wallTime } from "@/lib/booking/booking";
import { allowsPublicRelationLookup } from "@/lib/public-form/publicForm";
import { prisma } from "@/server/db/prisma";

export class BookingError extends Error {}

export async function checkBookingResource(
  db: Prisma.TransactionClient, appId: string, entity: EntitySpec, config: BookingConfig, resourceId: string, publicSpec?: AppSpec,
) {
  const resource = entity.fields.find((field) => field.fieldName === config.resourceField);
  if (resource?.relation) {
    if (publicSpec && !allowsPublicRelationLookup(publicSpec, resource.relation.targetEntity)) return false;
    const exists = await db.appDataRecord.findFirst({
      where: { appId, entityName: resource.relation.targetEntity, id: resourceId }, select: { id: true },
    });
    return Boolean(exists);
  }
  return Boolean(resource?.options?.some((option) => option.value === resourceId));
}

export async function readBlockingSlots(
  db: Prisma.TransactionClient, appId: string, entityName: string, config: BookingConfig, resource: string, excludeId?: string,
) {
  const rows = await db.appDataRecord.findMany({
    where: { appId, entityName, ...(excludeId ? { id: { not: excludeId } } : {}),
      data: { path: [config.resourceField], equals: resource } },
    select: { data: true },
  });
  return rows.flatMap((row) => {
    const slot = readBookingSlot(config, row.data as Record<string, unknown>);
    return slot && bookingBlocks(config, slot) ? [slot] : [];
  });
}

export function assertPublicBookingSlot(entity: EntitySpec | undefined, timezone: string, data: Record<string, unknown>) {
  const config = entity?.booking;
  if (!config?.publicSlots) return;
  const slot = readBookingSlot(config, data);
  const candidates = slot ? publicSlotCandidates(config.publicSlots, wallTime(new Date(slot.start), timezone).slice(0, 10), timezone) : [];
  if (!slot || !candidates.some(({ start, end }) => start === slot.start && end === slot.end)) {
    throw new BookingError("Khung giờ này đã hết hạn hoặc nằm ngoài giờ nhận lịch. Vui lòng chọn lại.");
  }
}

export async function withBookingTransaction<T>(entity: EntitySpec | undefined, work: (db: Prisma.TransactionClient) => Promise<T>) {
  if (!entity?.booking) return work(prisma);
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034") throw error;
      if (attempt >= 2) throw new BookingError("Lịch vừa thay đổi. Vui lòng thử đặt lại.");
    }
  }
}

export async function assertBookingAvailable(
  db: Prisma.TransactionClient, appId: string, entity: EntitySpec | undefined, data: Record<string, unknown>,
  excludeId?: string, publicSpec?: AppSpec
) {
  const config = entity?.booking;
  if (!entity || !config) return;
  const slot = readBookingSlot(config, data);
  if (!slot) throw new BookingError("Chọn tài nguyên và nhập giờ kết thúc sau giờ bắt đầu.");
  if (!await checkBookingResource(db, appId, entity, config, slot.resource, publicSpec)) {
    throw new BookingError("Tài nguyên đặt lịch đã không còn khả dụng.");
  }
  const statusValues = entity.fields.find((field) => field.fieldName === config.status?.field)?.options;
  if (config.status && !statusValues?.some((option) => option.value === slot.status)) throw new BookingError("Trạng thái đặt lịch không hợp lệ.");
  data[config.startField] = slot.start;
  data[config.endField] = slot.end;
  if (config.status) data[config.status.field] = slot.status ?? config.status.initial;
  if (!bookingBlocks(config, slot)) return;
  const existing = await readBlockingSlots(db, appId, entity.entityName, config, slot.resource, excludeId);
  if (existing.some((other) => overlaps(slot, other))) {
    throw new BookingError("Tài nguyên đã có lịch trong khung giờ này. Vui lòng chọn giờ khác.");
  }
}

export function createManyBookingAware(appId: string, entity: EntitySpec | undefined, rows: Prisma.AppDataRecordCreateManyInput[]) {
  return withBookingTransaction(entity, async (db) => {
    if (!entity?.booking) return db.appDataRecord.createMany({ data: rows });
    for (const row of rows) {
      const data = { ...(row.data as Record<string, unknown>) };
      await assertBookingAvailable(db, appId, entity, data);
      await db.appDataRecord.createMany({ data: [{ ...row, data: data as Prisma.InputJsonValue }] });
    }
    return { count: rows.length };
  });
}
