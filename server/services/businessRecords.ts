import { Prisma, type AppRole } from "@prisma/client";
import type { AppSpec, EntitySpec } from "@/lib/schemas/appSpecSchema";
import { buildRuntimeZodSchema } from "@/lib/validation/buildRuntimeZod";
import { validateBusinessRules } from "@/lib/workflow/businessRules";
import { hasDocumentFields, prepareDocumentData, validateDocumentFields } from "@/lib/validation/documentFields";
import { validatePrintTemplate } from "@/lib/print/printTemplate";
import { validateBookingConfig } from "@/lib/booking/booking";
import { validateGroupAccess } from "@/lib/security/groupAccess";

export type RecordActor = { role?: AppRole; userId?: string };
export const isBusinessAdmin = (role?: AppRole) => role === "OWNER" || role === "ADMIN";

export function businessRecordScope(
  spec: AppSpec,
  entityName: string,
  actor: RecordActor,
  operation: "read" | "write"
): Prisma.AppDataRecordWhereInput {
  if (!actor.role || isBusinessAdmin(actor.role)) return {};
  const userId = actor.userId || "__no_user__";
  const rls = spec.permissions?.rowLevelSecurity;
  const ownsRows = rls?.enabled && !(operation === "read" && rls.publicReadEntities?.includes(entityName))
    && (actor.role === "VIEWER" ? rls.viewerScope : rls.editorScope) === "own";
  const access = spec.entities.find((entity) => entity.entityName === entityName)?.business?.access;
  const requiresAssignment = access && (actor.role === "VIEWER" ? access.viewers : access.editors) === "assigned";
  return {
    ...(ownsRows ? { createdBy: userId } : {}),
    ...(requiresAssignment ? { data: { path: [access.assignmentField], equals: userId } } : {}),
  };
}

export function assertBusinessConfig(spec: AppSpec) {
  const [issue] = [...validateBusinessRules(spec), ...validateDocumentFields(spec)];
  if (issue) throw new BusinessRuleError(issue);
  for (const entity of spec.entities) {
    if (entity.groupAccess) {
      const error = validateGroupAccess(spec, entity, entity.groupAccess);
      if (error) throw new BusinessRuleError(`${entity.displayName} · Quyền theo nhóm: ${error}`);
    }
    if (entity.booking) {
      const error = validateBookingConfig(entity, entity.booking, spec.entities, spec.locale.timezone);
      if (error) throw new BusinessRuleError(`${entity.displayName} · Lịch: ${error}`);
    }
    if (!entity.printTemplate) continue;
    const issue = validatePrintTemplate(entity, entity.printTemplate);
    if (issue) throw new BusinessRuleError(`${entity.displayName} · Mẫu in: ${issue}`);
  }
}

export class BusinessRuleError extends Error {}

export async function prepareDocumentRecord(
  db: Prisma.TransactionClient, appId: string, entity: EntitySpec, input: Record<string, unknown>
) {
  const data = prepareDocumentData(entity.fields, input);
  for (const field of entity.fields) {
    if (!field.lineItems) continue;
    const rows = data[field.fieldName] as Record<string, unknown>[];
    for (const column of field.lineItems.columns) {
      if (!column.relation) continue;
      const ids = [...new Set(rows.flatMap((row) => typeof row[column.fieldName] === "string" ? [String(row[column.fieldName])] : []))];
      if (!ids.length) continue;
      const count = await db.appDataRecord.count({ where: { appId, entityName: column.relation.targetEntity, id: { in: ids } } });
      if (count !== ids.length) throw new BusinessRuleError(`"${field.label}" có liên kết không hợp lệ tại cột "${column.label}".`);
    }
  }
  return data;
}

export async function prepareBusinessRecord(
  db: Prisma.TransactionClient,
  appId: string,
  entity: EntitySpec,
  input: Record<string, unknown>,
  actor: RecordActor,
  options: { existing?: Record<string, unknown>; action?: boolean } = {}
): Promise<Prisma.InputJsonObject> {
  const data = { ...input };
  const { existing, action } = options;
  const assignmentField = entity.business?.access?.assignmentField;
  for (const { field, initialValue } of entity.business?.managedFields ?? []) {
    if (!action || data[field] === undefined) {
      data[field] = existing?.[field] === undefined ? initialValue : existing[field];
    }
  }
  if (assignmentField) {
    if (!action && !isBusinessAdmin(actor.role)) {
      const assignment = existing ? existing[assignmentField] : actor.userId;
      if (assignment === undefined) delete data[assignmentField];
      else data[assignmentField] = assignment;
    }
    const assignee = data[assignmentField];
    if (assignee && assignee !== actor.userId && assignee !== existing?.[assignmentField]) {
      const [member, owner] = await Promise.all([
        db.appMember.findUnique({ where: { app_user_unique: { appId, userId: String(assignee) } } }),
        db.appDefinition.findFirst({ where: { appId, ownerId: String(assignee) }, select: { appId: true } }),
      ]);
      if (!member && !owner) throw new BusinessRuleError("Người được phân công phải là thành viên ứng dụng.");
    }
  }
  const prepared = hasDocumentFields(entity.fields) ? await prepareDocumentRecord(db, appId, entity, data) : data;
  const validation = buildRuntimeZodSchema(entity.fields).safeParse(prepared);
  if (!validation.success) {
    const issue = validation.error.issues[0];
    const field = entity.fields.find(({ fieldName }) => fieldName === issue.path[0]);
    throw new BusinessRuleError(field ? `${field.label}: ${issue.message}` : issue.message);
  }
  for (const field of entity.fields) {
    const id = data[field.fieldName];
    if (!field.relation || id === undefined || id === null || id === "") continue;
    const target = await db.appDataRecord.findFirst({
      where: { id: String(id), appId, entityName: field.relation.targetEntity },
      select: { id: true },
    });
    if (!target) throw new BusinessRuleError(`Không tìm thấy bản ghi liên kết cho "${field.label}".`);
  }
  const stored = JSON.parse(JSON.stringify(validation.data)) as Prisma.InputJsonObject;
  return { ...existing, ...stored } as Prisma.InputJsonObject;
}
