import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { formatPrintValue, getPrintTemplate, getPrintValues, validatePrintTemplate, type PrintValue } from "@/lib/print/printTemplate";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { recordAccessScope } from "@/server/services/groupAccess";

export async function loadPrintDocument(appId: string, entityName: string, recordId: string) {
  if (entityName.startsWith("__")) return null;
  const actor = await requireAppRole(appId, "VIEWER");
  if (!actor.authorized) return null;
  const app = await prisma.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
  const spec = AppSpecSchema.safeParse(app?.spec).data;
  const entity = spec?.entities.find((item) => item.entityName === entityName);
  if (!spec || !entity) return null;
  const template = getPrintTemplate(entity);
  if (!template || validatePrintTemplate(entity, template)) return null;
  const record = await prisma.appDataRecord.findFirst({
    where: { id: recordId, appId, entityName, ...await recordAccessScope(spec, appId, entityName, actor, "read") },
    select: { data: true },
  });
  if (!record) return null;
  const values = getPrintValues(entity, template, record.data as Record<string, unknown>);
  const links = new Map<string, Set<string>>();
  for (const { field, value } of [...values.header, ...values.rows.flat(), ...values.totals]) {
    if (!field.relation || typeof value !== "string" || field.relation.targetEntity.startsWith("__")) continue;
    const ids = links.get(field.relation.targetEntity) ?? new Set<string>();
    ids.add(value);
    links.set(field.relation.targetEntity, ids);
  }
  const related = await Promise.all([...links].map(async ([entityName, ids]) => {
    const rows = await prisma.appDataRecord.findMany({
      where: { id: { in: [...ids] }, appId, entityName, ...await recordAccessScope(spec, appId, entityName, actor, "read") },
      select: { id: true, data: true },
    });
    return [entityName, new Map(rows.map((row) => [row.id, row.data as Record<string, unknown>]))] as const;
  }));
  const lookup = new Map(related);
  const format = (value: PrintValue) => formatPrintValue(value, spec.locale, (relation, id) => {
    const text = lookup.get(relation.targetEntity)?.get(id)?.[relation.displayField];
    return typeof text === "string" || typeof text === "number" ? String(text) : undefined;
  });
  return {
    title: template.title, paper: template.paper, footer: template.footer,
    appName: spec.appName,
    header: values.header.map((value) => ({ label: value.field.label, value: format(value) })),
    totals: values.totals.map((value) => ({ label: value.field.label, value: format(value) })),
    columns: values.columns.map((column) => column.label),
    rows: values.rows.map((row) => row.map(format)),
  };
}
