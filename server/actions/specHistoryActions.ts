"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { findBreakingChanges, type ExistingRecord } from "@/lib/schema-evolution/diffAppSpec";
import { prisma } from "@/server/db/prisma";
import { requireAppRole } from "@/server/security/rbac";
import { SPEC_HISTORY_ENTITY, SYSTEM_ENTITIES, saveSpecSnapshot } from "@/server/services/specHistory";

/** Khôi phục AppSpec về phiên bản ngay trước lần thay đổi gần nhất. */
export async function restorePreviousSpecAction(
  appId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) return { success: false, error: authCheck.error };

    const [app, snapshot] = await Promise.all([
      prisma.appDefinition.findUnique({ where: { appId } }),
      prisma.appDataRecord.findFirst({
        where: { appId, entityName: SPEC_HISTORY_ENTITY },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    if (!app) return { success: false, error: "Không tìm thấy ứng dụng." };
    if (!snapshot) return { success: false, error: "Chưa có phiên bản cũ để khôi phục." };

    const current = AppSpecSchema.parse(app.spec);
    const previous = AppSpecSchema.parse((snapshot.data as { spec: unknown }).spec);

    const records = await prisma.appDataRecord.findMany({
      where: { appId, entityName: { notIn: SYSTEM_ENTITIES } },
      select: { entityName: true, data: true },
    });
    const issues = findBreakingChanges(current, previous, records as ExistingRecord[]);
    if (issues.length > 0) {
      return { success: false, error: `Không thể khôi phục vì: ${issues.join("; ")}.` };
    }

    await prisma.appDefinition.update({
      where: { appId },
      data: {
        appName: previous.appName,
        description: previous.description || null,
        spec: previous as unknown as Prisma.InputJsonValue,
      },
    });
    // Bản vừa dùng được thay bằng bản hiện tại, để bấm lần nữa sẽ hoàn tác việc khôi phục.
    await prisma.appDataRecord.delete({ where: { id: snapshot.id } });
    await saveSpecSnapshot(appId, current, "Trước khi khôi phục phiên bản cũ");

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error: unknown) {
    console.error("restorePreviousSpecAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể khôi phục phiên bản",
    };
  }
}
