"use server";

import { createHash } from "node:crypto";
import { Prisma, type AppRole } from "@prisma/client";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { AppSpecSchema, BusinessRulesSchema } from "@/lib/schemas/appSpecSchema";
import { businessAssignmentValues, businessConditionsMatch, canRunBusinessAction, withBusinessDefaults } from "@/lib/workflow/businessRules";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import {
  assertBusinessConfig, BusinessRuleError, prepareBusinessRecord,
} from "@/server/services/businessRecords";
import { assertGroupRecordWrite, recordAccessScope } from "@/server/services/groupAccess";
import { SPEC_HISTORY_ENTITY } from "@/server/services/specHistory";
import { DocumentFieldError, prepareDocumentData } from "@/lib/validation/documentFields";
import { findStockPosting, postStock, stockPostingId } from "@/server/services/stockPosting";
import { assertBookingAvailable, BookingError } from "@/server/services/bookingRecords";

function actionError(error: unknown) {
  if (error instanceof BusinessRuleError || error instanceof DocumentFieldError || error instanceof BookingError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2034", "P2002"].includes(error.code)) {
    return "Dữ liệu vừa thay đổi. Vui lòng tải lại và thử lại.";
  }
  console.error("business action", error);
  return "Không thể hoàn tất thao tác nghiệp vụ.";
}

async function runSerializableAction(work: (tx: Prisma.TransactionClient) => Promise<void>) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      return;
    } catch (error) {
      if (attempt >= 2 || !(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034") throw error;
    }
  }
}

export async function saveBusinessRulesAction(appId: string, entityName: string, input: unknown) {
  const auth = await requireAppRole(appId, "ADMIN");
  if (!auth.authorized) return { success: false, error: auth.error };
  const parsed = BusinessRulesSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Cấu hình hành động không hợp lệ." };
  try {
    await prisma.$transaction(async (tx) => {
      const app = await tx.appDefinition.findUnique({ where: { appId } });
      if (!app) throw new BusinessRuleError("Không tìm thấy ứng dụng.");
      const spec = AppSpecSchema.parse(app.spec);
      const entity = spec.entities.find((item) => item.entityName === entityName);
      if (!entity) throw new BusinessRuleError("Không tìm thấy bảng.");
      const before = app.spec as Prisma.InputJsonValue;
      if (parsed.data.actions.length || parsed.data.managedFields.length || parsed.data.access) entity.business = parsed.data;
      else delete entity.business;
      assertBusinessConfig(spec);
      await tx.appDefinition.update({ where: { appId }, data: { spec: spec as Prisma.InputJsonValue } });
      await tx.appDataRecord.create({
        data: { appId, entityName: SPEC_HISTORY_ENTITY, data: { spec: before, reason: "Thay đổi hành động nghiệp vụ" } },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: actionError(error) };
  }
}

export async function runBusinessAction(
  appId: string, entityName: string, recordId: string, actionId: string, expectedVersion: string
) {
  const auth = await requireAppRole(appId, "EDITOR");
  if (!auth.authorized || !auth.role || !auth.userId) {
    return { success: false, error: auth.error ?? "Bạn không có quyền thực hiện hành động." };
  }
  const result = await executeBusinessRecord(appId, entityName, recordId, actionId, expectedVersion, { role: auth.role, userId: auth.userId }, false);
  if (result.success) revalidatePath(`/app/${appId}`);
  return result;
}

const BatchRowsSchema = z.array(z.object({ id: z.string().min(1).max(150), expectedVersion: z.string().min(1).max(30) })).min(1).max(100);

export async function runBusinessActionBatch(appId: string, entityName: string, actionId: string, input: unknown) {
  const auth = await requireAppRole(appId, "EDITOR");
  if (!auth.authorized || !auth.role || !auth.userId) {
    return { success: false, error: auth.error ?? "Bạn không có quyền thực hiện hành động hàng loạt." };
  }
  const parsed = BatchRowsSchema.safeParse(input);
  if (!parsed.success || new Set(parsed.data.map((row) => row.id)).size !== parsed.data.length) {
    return { success: false, error: "Chọn từ 1 đến 100 bản ghi khác nhau." };
  }
  const actor = { role: auth.role, userId: auth.userId };
  const results = [];
  for (let index = 0; index < parsed.data.length; index += 4) {
    const chunk = await Promise.all(parsed.data.slice(index, index + 4).map(async ({ id, expectedVersion }) => ({
      id, ...await executeBusinessRecord(appId, entityName, id, actionId, expectedVersion, actor, true),
    })));
    results.push(...chunk);
  }
  if (results.some((item) => item.success)) revalidatePath(`/app/${appId}`);
  return { success: true, results };
}

async function executeBusinessRecord(
  appId: string, entityName: string, recordId: string, actionId: string, expectedVersion: string,
  actor: { role: AppRole; userId: string }, batch: boolean,
) {
  const { role, userId } = actor;
  if (typeof expectedVersion !== "string" || expectedVersion.length > 30 || !Number.isFinite(Date.parse(expectedVersion))) {
    return { success: false, error: "Phiên bản bản ghi không hợp lệ." };
  }
  const auditId = createHash("sha256")
    .update(JSON.stringify([appId, entityName, recordId, actionId, expectedVersion, userId]))
    .digest("hex");
  try {
    await runSerializableAction(async (tx) => {
      const app = await tx.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
      if (!app) throw new BusinessRuleError("Không tìm thấy ứng dụng.");
      const spec = AppSpecSchema.parse(app.spec);
      assertBusinessConfig(spec);
      const entity = spec.entities.find((item) => item.entityName === entityName);
      const action = entity?.business?.actions.find((item) => item.id === actionId);
      if (!entity || !action || !canRunBusinessAction(role, action)) {
        throw new BusinessRuleError("Hành động không khả dụng với vai trò của bạn.");
      }
      if (batch && (!action.allowBatch || action.related || action.stockAdjustment)) {
        throw new BusinessRuleError("Hành động này chưa được bật để chạy hàng loạt.");
      }
      await assertGroupRecordWrite(tx, spec, appId, entityName, actor);
      const where = { appId, entityName, id: recordId, ...await recordAccessScope(spec, appId, entityName, actor, "write", tx) };
      const source = await tx.appDataRecord.findFirst({ where });
      if (!source) throw new BusinessRuleError("Bạn không có quyền thao tác trên bản ghi này.");
      if (entity.fields.some((field) => field.lineItems)) {
        const posting = await findStockPosting(tx, appId, entityName, recordId);
        if (posting) {
          if (action.stockAdjustment && (posting.data as { actionId?: string }).actionId === actionId) return;
          throw new BusinessRuleError("Chứng từ đã chốt tồn kho.");
        }
      }
      const completed = await tx.appDataRecord.findFirst({
        where: { id: auditId, appId, entityName: "__system_audit" }, select: { id: true },
      });
      if (completed) return;
      if (source.updatedAt.toISOString() !== expectedVersion) throw new BusinessRuleError("Bản ghi đã thay đổi. Vui lòng tải lại.");
      const sourceData = prepareDocumentData(entity.fields, withBusinessDefaults(source.data as Record<string, unknown>, entity.business));
      if (!businessConditionsMatch(action, sourceData)) throw new BusinessRuleError("Bản ghi chưa đáp ứng điều kiện của hành động.");
      const updates = businessAssignmentValues(action.updates, sourceData, recordId, userId);
      const data = await prepareBusinessRecord(tx, appId, entity, { ...sourceData, ...updates }, actor, { existing: sourceData, action: true, spec });
      await assertGroupRecordWrite(tx, spec, appId, entityName, actor, data);
      await assertBookingAvailable(tx, appId, entity, data, recordId);
      const stockChanges = action.stockAdjustment ? await postStock(tx, appId, spec, entity, action.stockAdjustment, sourceData, actor) : undefined;
      const changed = await tx.appDataRecord.updateMany({
        where: { ...where, updatedAt: source.updatedAt },
        data: { data, updatedBy: userId, updatedAt: new Date(Math.max(Date.now(), source.updatedAt.getTime() + 1)) },
      });
      if (changed.count !== 1) throw new BusinessRuleError("Bản ghi đã thay đổi. Vui lòng tải lại.");
      let relatedRecordId: string | undefined;
      const related = action.related;
      if (related) {
        const targetName = related.kind === "create" ? related.entityName
          : entity.fields.find(({ fieldName }) => fieldName === related.relationField)?.relation?.targetEntity;
        const target = spec.entities.find((item) => item.entityName === targetName);
        if (!target) throw new BusinessRuleError("Không tìm thấy bảng liên quan.");
        await assertGroupRecordWrite(tx, spec, appId, target.entityName, actor);
        const values = businessAssignmentValues(related.values, sourceData, recordId, userId);
        if (related.kind === "create") {
          const data = await prepareBusinessRecord(tx, appId, target, values, actor, { spec });
          await assertGroupRecordWrite(tx, spec, appId, target.entityName, actor, data);
          await assertBookingAvailable(tx, appId, target, data);
          const row = await tx.appDataRecord.create({ data: { appId, entityName: target.entityName, data, createdBy: userId, updatedBy: userId } });
          relatedRecordId = row.id;
        } else {
          const relatedId = sourceData[related.relationField];
          if (typeof relatedId !== "string" || relatedId === recordId) throw new BusinessRuleError("Cần chọn một bản ghi liên kết khác.");
          const scope = { appId, entityName: target.entityName, id: relatedId, ...await recordAccessScope(spec, appId, target.entityName, actor, "write", tx) };
          const row = await tx.appDataRecord.findFirst({ where: scope });
          if (!row) throw new BusinessRuleError("Bạn không có quyền cập nhật bản ghi liên quan.");
          if (target.fields.some((field) => field.lineItems) && await findStockPosting(tx, appId, target.entityName, relatedId)) {
            throw new BusinessRuleError("Chứng từ liên quan đã chốt tồn kho.");
          }
          const existing = row.data as Record<string, unknown>;
          const data = await prepareBusinessRecord(tx, appId, target, { ...existing, ...values }, actor, { existing, spec });
          await assertGroupRecordWrite(tx, spec, appId, target.entityName, actor, data);
          await assertBookingAvailable(tx, appId, target, data, relatedId);
          const result = await tx.appDataRecord.updateMany({ where: { ...scope, updatedAt: row.updatedAt }, data: { data, updatedBy: userId } });
          if (result.count !== 1) throw new BusinessRuleError("Bản ghi liên quan vừa thay đổi. Vui lòng thử lại.");
          relatedRecordId = relatedId;
        }
      }
      await tx.appDataRecord.create({
        data: {
          id: stockChanges ? stockPostingId(appId, entityName, recordId) : auditId,
          appId, entityName: "__system_audit", createdBy: userId,
          data: {
            action: "BUSINESS_ACTION", actionId, targetEntity: entityName, recordId,
            summary: action.label, actorRole: role, ...(relatedRecordId ? { relatedRecordId } : {}),
            ...(stockChanges ? { stockChanges, stockDirection: action.stockAdjustment?.direction ?? "" } : {}),
          },
        },
      });
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: actionError(error) };
  }
}
