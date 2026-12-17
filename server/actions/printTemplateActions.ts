"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { AppSpecSchema, PrintTemplateSchema } from "@/lib/schemas/appSpecSchema";
import { validatePrintTemplate } from "@/lib/print/printTemplate";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { SPEC_HISTORY_ENTITY } from "@/server/services/specHistory";

export async function savePrintTemplateAction(appId: string, entityName: string, input: unknown) {
  const auth = await requireAppRole(appId, "ADMIN");
  if (!auth.authorized) return { success: false, error: auth.error };
  const parsed = PrintTemplateSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Mẫu in không hợp lệ." };
  try {
    const result = await prisma.$transaction(async (tx) => {
      const app = await tx.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
      const spec = AppSpecSchema.safeParse(app?.spec).data;
      const entity = spec?.entities.find((item) => item.entityName === entityName && !item.entityName.startsWith("__"));
      if (!app || !spec || !entity) return { success: false, error: "Không tìm thấy bảng để lưu mẫu in." };
      const error = validatePrintTemplate(entity, parsed.data);
      if (error) return { success: false, error };
      entity.printTemplate = parsed.data;
      await tx.appDefinition.update({ where: { appId }, data: { spec: spec as Prisma.InputJsonValue } });
      await tx.appDataRecord.create({ data: {
        appId, entityName: SPEC_HISTORY_ENTITY, data: { spec: app.spec as Prisma.InputJsonValue, reason: "Thay đổi mẫu in" },
      } });
      return { success: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (result.success) revalidatePath(`/app/${appId}`, "layout");
    return result;
  } catch (error) {
    console.error("savePrintTemplateAction", error);
    return { success: false, error: "Không thể lưu mẫu in. Vui lòng tải lại và thử lại." };
  }
}
