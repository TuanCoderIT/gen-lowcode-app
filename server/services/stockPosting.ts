import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { AppSpec, BusinessAction, EntitySpec } from "@/lib/schemas/appSpecSchema";
import { getStockTarget } from "@/lib/workflow/businessRules";
import { BusinessRuleError, prepareBusinessRecord, type RecordActor } from "@/server/services/businessRecords";
import { recordAccessScope } from "@/server/services/groupAccess";

const scale = 1_000_000;
type Adjustment = NonNullable<BusinessAction["stockAdjustment"]>;

export function stockPostingId(appId: string, entityName: string, recordId: string) {
  return createHash("sha256").update(JSON.stringify(["stock_posting", appId, entityName, recordId])).digest("hex");
}

export async function findStockPosting(db: Prisma.TransactionClient, appId: string, entityName: string, recordId: string) {
  const id = stockPostingId(appId, entityName, recordId);
  const posting = await db.appDataRecord.findFirst({
    where: { id, appId, entityName: "__system_audit" }, select: { id: true, data: true },
  });
  return posting?.id === id ? posting : null;
}

function quantityUnits(value: unknown, label: string, minimum: number) {
  if (typeof value === "number" && value >= minimum) {
    const units = Math.round(value * scale);
    if (Number.isSafeInteger(units) && units / scale === value) return units;
  }
  throw new BusinessRuleError(`${label} phải là số hợp lệ, tối đa 6 chữ số thập phân.`);
}

export async function postStock(
  tx: Prisma.TransactionClient, appId: string, spec: AppSpec, entity: EntitySpec, adjustment: Adjustment,
  data: Record<string, unknown>, actor: RecordActor
) {
  const { target, product, stock } = getStockTarget(spec, entity, adjustment);
  if (!target || !product?.relation || !stock) throw new BusinessRuleError("Cấu hình điều chỉnh tồn kho không hợp lệ.");
  const rows = data[adjustment.itemsField];
  if (!Array.isArray(rows) || rows.length === 0) throw new BusinessRuleError("Chứng từ cần ít nhất một dòng hàng để chốt.");
  const quantities = new Map<string, number>();
  rows.forEach((row: Record<string, unknown>, index) => {
    const id = row[adjustment.productColumn];
    if (typeof id !== "string" || !id) throw new BusinessRuleError(`Dòng ${index + 1} chưa chọn mặt hàng.`);
    const qty = quantityUnits(row[adjustment.quantityColumn], `Số lượng dòng ${index + 1}`, 1 / scale);
    const total = (quantities.get(id) ?? 0) + qty;
    if (!Number.isSafeInteger(total)) throw new BusinessRuleError("Tổng số lượng mặt hàng vượt giới hạn.");
    quantities.set(id, total);
  });

  const scope = { appId, entityName: target.entityName, ...await recordAccessScope(spec, appId, target.entityName, actor, "write", tx) };
  const targets = await tx.appDataRecord.findMany({
    where: { ...scope, id: { in: [...quantities.keys()] } },
    orderBy: { id: "asc" },
  });
  if (targets.length !== quantities.size) throw new BusinessRuleError("Có mặt hàng không tồn tại hoặc nằm ngoài phạm vi được cập nhật tồn.");
  const changes = targets.map((row) => {
    const existing = row.data as Record<string, unknown>;
    const label = String(existing[product.relation!.displayField] ?? row.id);
    const units = quantities.get(row.id)!;
    const before = quantityUnits(existing[stock.fieldName] ?? 0, `Tồn của "${label}"`, 0);
    const after = adjustment.direction === "decrease" ? before - units : before + units;
    if (after < 0) throw new BusinessRuleError(`Không đủ tồn kho cho "${label}". Cần ${units / scale}, hiện có ${before / scale}.`);
    if (!Number.isSafeInteger(after)) throw new BusinessRuleError(`Tồn kho của "${label}" vượt giới hạn.`);
    return { row, existing, before: before / scale, after: after / scale, quantity: units / scale };
  });
  for (const { row, existing, after } of changes) {
    const data = await prepareBusinessRecord(tx, appId, target, { ...existing, [stock.fieldName]: after }, actor, { existing, spec });
    if (data[stock.fieldName] !== after) throw new BusinessRuleError("Không thể ghi mức tồn kho mới.");
    const result = await tx.appDataRecord.updateMany({
      where: { ...scope, id: row.id, updatedAt: row.updatedAt },
      data: { data, updatedBy: actor.userId, updatedAt: new Date(Math.max(Date.now(), row.updatedAt.getTime() + 1)) },
    });
    if (result.count !== 1) throw new BusinessRuleError("Tồn kho vừa thay đổi. Vui lòng tải lại và thử lại.");
  }
  return changes.map(({ row, before, after, quantity }) => ({ productId: row.id, before, after, quantity }));
}
