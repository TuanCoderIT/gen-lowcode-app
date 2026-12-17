import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

/** Lịch sử AppSpec lưu trong bảng bản ghi dưới thực thể hệ thống, không thêm bảng mới. */
export const SPEC_HISTORY_ENTITY = "__spec_history";

/**
 * Liệt kê tường minh các thực thể hệ thống. Không lọc bằng startsWith("__") trong Prisma:
 * điều kiện đó thành SQL LIKE, ký tự "_" là đại diện nên sẽ loại cả thực thể nghiệp vụ.
 */
export const SYSTEM_ENTITIES = ["__system_audit", SPEC_HISTORY_ENTITY];

export async function saveSpecSnapshot(
  appId: string, spec: unknown, reason: string, db: Pick<Prisma.TransactionClient, "appDataRecord"> = prisma,
) {
  await db.appDataRecord.create({
    data: {
      appId,
      entityName: SPEC_HISTORY_ENTITY,
      data: {
        reason,
        spec: spec as Prisma.InputJsonValue,
        timestamp: new Date().toISOString(),
      },
    },
  });
}
