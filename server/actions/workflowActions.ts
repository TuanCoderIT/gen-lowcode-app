"use server";

import { requireAppRole } from "@/server/security/rbac";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import {
  AppSpecSchema,
  WorkflowSchema,
  type Workflow,
} from "@/lib/schemas/appSpecSchema";
import { prisma } from "@/server/db/prisma";

export async function saveWorkflowAction(
  appId: string,
  workflow: Workflow
): Promise<{ success: boolean; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "ADMIN");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }
    const parsedWorkflow = WorkflowSchema.parse(workflow);
    const app = await prisma.appDefinition.findUnique({ where: { appId } });
    if (!app) return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };

    const spec = AppSpecSchema.parse(app.spec);
    await prisma.appDefinition.update({
      where: { appId },
      data: {
        spec: { ...spec, workflow: parsedWorkflow } as unknown as Prisma.InputJsonValue,
      },
    });
    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể lưu workflow",
    };
  }
}
