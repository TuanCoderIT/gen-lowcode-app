"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { AppSpecSchema, BookingSchema } from "@/lib/schemas/appSpecSchema";
import { overlaps, publicSlotCandidates, readBookingSlot, toBookingIso, validateBookingConfig } from "@/lib/booking/booking";
import { getPublicFields, isPublicFormEnabled, isPublicFormExpired, pickPublicEntity } from "@/lib/public-form/publicForm";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { recordAccessScope } from "@/server/services/groupAccess";
import { SPEC_HISTORY_ENTITY } from "@/server/services/specHistory";
import { checkBookingResource, readBlockingSlots } from "@/server/services/bookingRecords";
import { getClientIp } from "@/server/security/clientIp";
import { checkRateLimit } from "@/server/security/rateLimiter";

export async function getPublicBookingSlotsAction(appId: string, entityName: string, resource: string, day: string) {
  if (typeof appId !== "string" || !appId || appId.length > 150 ||
    typeof resource !== "string" || !resource || resource.length > 150 ||
    typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return { success: false, error: "Chọn tài nguyên và ngày đặt lịch." };
  }
  try {
    const ip = await getClientIp();
    if (!checkRateLimit(`public_slots_${ip}_${appId}`, 30).allowed) {
      return { success: false, error: "Bạn đã tra giờ trống quá nhiều lần. Vui lòng thử lại sau." };
    }
    const app = await prisma.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
    const spec = AppSpecSchema.safeParse(app?.spec).data;
    const entity = spec && pickPublicEntity(spec);
    const config = entity?.booking;
    if (!spec || !entity || entity.entityName !== entityName || !config?.publicSlots ||
      !isPublicFormEnabled(spec) || isPublicFormExpired(spec)) {
      return { success: false, error: "Biểu mẫu chọn giờ chưa mở hoặc đã hết hạn." };
    }
    const fields = getPublicFields(entity).map((field) => field.fieldName);
    if (![config.resourceField, config.startField, config.endField].every((field) => fields.includes(field))) {
      return { success: false, error: "Biểu mẫu chưa cấu hình đủ trường đặt lịch." };
    }
    const candidates = publicSlotCandidates(config.publicSlots, day, spec.locale.timezone);
    if (!await checkBookingResource(prisma, appId, entity, config, resource, spec)) {
      return { success: false, error: "Tài nguyên đặt lịch đã không còn khả dụng." };
    }
    const occupied = candidates.length ? await readBlockingSlots(prisma, appId, entityName, config, resource) : [];
    return { success: true, slots: candidates.filter((slot) => !occupied.some((other) => overlaps(slot, other))) };
  } catch (error) {
    console.error("getPublicBookingSlotsAction", error);
    return { success: false, error: "Không thể tải giờ trống. Vui lòng thử lại." };
  }
}

export async function saveBookingAction(appId: string, entityName: string, value: unknown) {
  const auth = await requireAppRole(appId, "ADMIN");
  if (!auth.authorized) return { success: false, error: auth.error };
  const parsed = BookingSchema.safeParse(value);
  if (!parsed.success) return { success: false, error: "Cấu hình lịch chưa đầy đủ." };
  try {
    const result = await prisma.$transaction(async (tx) => {
      const app = await tx.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
      const spec = AppSpecSchema.safeParse(app?.spec).data;
      const entity = spec?.entities.find((item) => item.entityName === entityName && !item.entityName.startsWith("__"));
      if (!app || !spec || !entity) return { success: false, error: "Không tìm thấy bảng đặt lịch." };
      const error = validateBookingConfig(entity, parsed.data, spec.entities, spec.locale.timezone);
      if (error) return { success: false, error };
      entity.booking = parsed.data;
      await tx.appDefinition.update({ where: { appId }, data: { spec: spec as Prisma.InputJsonValue } });
      await tx.appDataRecord.create({ data: {
        appId, entityName: SPEC_HISTORY_ENTITY, data: { spec: app.spec as Prisma.InputJsonValue, reason: "Thay đổi cấu hình lịch" },
      } });
      return { success: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (result.success) {
      revalidatePath(`/app/${appId}`);
      revalidatePath(`/share/${appId}`);
      revalidatePath(`/embed/${appId}`);
    }
    return result;
  } catch (error) {
    console.error("saveBookingAction", error);
    return { success: false, error: "Không thể lưu cấu hình lịch. Vui lòng thử lại." };
  }
}

export async function getBookingCalendarAction(appId: string, entityName: string, from: string, to: string) {
  const auth = await requireAppRole(appId, "VIEWER");
  if (!auth.authorized) return { success: false, error: auth.error };
  const start = toBookingIso(from);
  const end = toBookingIso(to);
  if (!start || !end || start >= end || Date.parse(end) - Date.parse(start) > 32 * 86_400_000) {
    return { success: false, error: "Khoảng ngày của lịch không hợp lệ." };
  }
  try {
    const app = await prisma.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
    const spec = AppSpecSchema.safeParse(app?.spec).data;
    const entity = spec?.entities.find((item) => item.entityName === entityName && !item.entityName.startsWith("__"));
    const config = entity?.booking;
    if (!spec || !entity || !config) return { success: false, error: "Bảng này chưa được cấu hình lịch." };
    const rows = await prisma.appDataRecord.findMany({
      where: { appId, entityName, ...await recordAccessScope(spec, appId, entityName, auth, "read") },
      select: { id: true, data: true },
    });
    const entries = rows.flatMap((row) => {
      const values = row.data as Record<string, unknown>;
      const slot = readBookingSlot(config, values);
      if (!slot || !overlaps(slot, { start, end })) return [];
      const title = config.titleField ? values[config.titleField] : undefined;
      return [{ ...slot, id: row.id, title: typeof title === "string" && title.trim() ? title : entity.displayName }];
    });
    const field = entity.fields.find((item) => item.fieldName === config.resourceField);
    const labels = new Map(field?.options?.map((option) => [option.value, option.label]));
    if (field?.relation && entries.length) {
      const { targetEntity, displayField } = field.relation;
      const linked = await prisma.appDataRecord.findMany({
        where: { appId, entityName: targetEntity, id: { in: [...new Set(entries.map((entry) => entry.resource))] },
          ...await recordAccessScope(spec, appId, targetEntity, auth, "read") },
        select: { id: true, data: true },
      });
      for (const row of linked) {
        const name = (row.data as Record<string, unknown>)[displayField];
        if (typeof name === "string") labels.set(row.id, name);
      }
    }
    return { success: true, entries: entries.map((entry) => ({ ...entry, resourceLabel: labels.get(entry.resource) ?? "Tài nguyên" })) };
  } catch (error) {
    console.error("getBookingCalendarAction", error);
    return { success: false, error: "Không thể tải lịch." };
  }
}
