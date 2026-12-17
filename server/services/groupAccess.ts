import type { Prisma } from "@prisma/client";
import type { AppSpec, GroupAccess } from "@/lib/schemas/appSpecSchema";
import { isMembershipTable } from "@/lib/security/groupAccess";
import { prisma } from "@/server/db/prisma";
import { businessRecordScope, BusinessRuleError, isBusinessAdmin, type RecordActor } from "@/server/services/businessRecords";

const deny: Prisma.AppDataRecordWhereInput = { AND: [{ id: { in: [] } }] };

function relevantConfig(spec: AppSpec, entityName: string, actor: RecordActor) {
  const config = spec.entities.find((entity) => entity.entityName === entityName)?.groupAccess;
  return actor.role === "VIEWER" || (actor.role === "EDITOR" && config?.restrictEditors) ? config : undefined;
}

async function assignedGroups(db: Prisma.TransactionClient, appId: string, config: GroupAccess, userId?: string) {
  if (!userId) return [];
  const memberships = await db.appDataRecord.findMany({
    where: { appId, entityName: config.membershipEntity, data: { path: [config.membershipUserField], equals: userId } },
    select: { data: true },
  });
  return [...new Set(memberships.flatMap(({ data }) => {
    const group = (data as Record<string, unknown>)[config.membershipGroupField];
    return typeof group === "string" && group ? [group] : [];
  }))];
}

export async function recordAccessScope(
  spec: AppSpec, appId: string, entityName: string, actor: RecordActor,
  operation: "read" | "write", db: Prisma.TransactionClient = prisma,
): Promise<Prisma.AppDataRecordWhereInput> {
  const base = businessRecordScope(spec, entityName, actor, operation);
  if (isBusinessAdmin(actor.role)) return base;
  if (isMembershipTable(spec, entityName)) return deny;
  const config = relevantConfig(spec, entityName, actor);
  if (!config) return base;
  const groups = await assignedGroups(db, appId, config, actor.userId);
  if (!groups.length) return deny;
  if (config.groupField === "id") return { ...base, AND: [{ id: { in: groups } }] };
  return { ...base, OR: groups.map((group) => ({ data: { path: [config.groupField], equals: group } })) };
}

export async function assertGroupRecordWrite(
  db: Prisma.TransactionClient, spec: AppSpec | undefined, appId: string, entityName: string,
  actor: RecordActor, data?: Record<string, unknown>,
) {
  if (!spec) return;
  const admin = isBusinessAdmin(actor.role);
  if (!admin && isMembershipTable(spec, entityName)) throw new BusinessRuleError("Chỉ quản trị viên được thay đổi bảng ghi danh.");
  const entity = spec.entities.find((item) => item.entityName === entityName);
  const config = entity?.groupAccess;
  if (!entity || !config || !data || config.groupField === "id") return;
  const group = data[config.groupField];
  if (typeof group !== "string" || !group) throw new BusinessRuleError("Chọn nhóm cho bản ghi.");
  if (!admin && relevantConfig(spec, entityName, actor) && !(await assignedGroups(db, appId, config, actor.userId)).includes(group)) {
    throw new BusinessRuleError("Bạn không có quyền ghi dữ liệu của nhóm này.");
  }
  for (const field of entity.fields) {
    if (!field.relation || field.fieldName === config.groupField || typeof data[field.fieldName] !== "string" || !data[field.fieldName]) continue;
    const target = spec.entities.find((item) => item.entityName === field.relation?.targetEntity);
    const other = target?.groupAccess;
    if (!target || !other || other.groupField === "id" || other.membershipEntity !== config.membershipEntity ||
      other.membershipGroupField !== config.membershipGroupField) continue;
    const linked = await db.appDataRecord.findFirst({ where: {
      appId, entityName: target.entityName, id: String(data[field.fieldName]),
      data: { path: [other.groupField], equals: group },
    }, select: { id: true } });
    if (!linked) throw new BusinessRuleError(`"${field.label}" phải thuộc cùng nhóm với bản ghi này.`);
  }
}
