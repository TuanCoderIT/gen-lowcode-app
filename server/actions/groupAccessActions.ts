"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { AppSpecSchema, GroupAccessSchema } from "@/lib/schemas/appSpecSchema";
import { validateGroupAccess } from "@/lib/security/groupAccess";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { SPEC_HISTORY_ENTITY } from "@/server/services/specHistory";

export async function saveGroupAccessAction(appId: string, entityName: string, input: unknown) {
  const auth = await requireAppRole(appId, "ADMIN");
  if (!auth.authorized) return { success: false, error: auth.error };
  const parsed = GroupAccessSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Cấu hình quyền theo nhóm chưa đầy đủ." };
  try {
    const result = await prisma.$transaction(async (db) => {
      const app = await db.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
      const spec = AppSpecSchema.safeParse(app?.spec).data;
      const entity = spec?.entities.find((item) => item.entityName === entityName && !item.entityName.startsWith("__"));
      if (!app || !spec || !entity) return { success: false, error: "Không tìm thấy bảng." };
      entity.groupAccess = parsed.data;
      for (const item of spec.entities) {
        if (!item.groupAccess) continue;
        const error = validateGroupAccess(spec, item, item.groupAccess);
        if (error) return { success: false, error };
      }
      await db.appDefinition.update({ where: { appId }, data: { spec: spec as Prisma.InputJsonValue } });
      await db.appDataRecord.create({ data: {
        appId, entityName: SPEC_HISTORY_ENTITY, data: { spec: app.spec as Prisma.InputJsonValue, reason: "Thay đổi quyền theo nhóm" },
      } });
      return { success: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (result.success) {
      revalidatePath(`/app/${appId}`);
      revalidatePath(`/share/${appId}`);
    }
    return result;
  } catch (error) {
    console.error("saveGroupAccessAction", error);
    return { success: false, error: "Không thể lưu quyền theo nhóm. Vui lòng thử lại." };
  }
}
