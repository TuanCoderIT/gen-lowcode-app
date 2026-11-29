"use server";

import { requireAppRole } from "@/server/security/rbac";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import {
  AppSpecSchema,
  SavedViewSchema,
  SavedViewsConfigSchema,
  SavedView,
  SavedViewsConfig,
  ViewMode,
} from "@/lib/schemas/appSpecSchema";
import { prisma } from "@/server/db/prisma";

type SavedViewActionResult = {
  success: boolean;
  savedViews?: SavedViewsConfig;
  error?: string;
};

async function readSavedViews(appId: string) {
  const app = await prisma.appDefinition.findUnique({ where: { appId } });
  if (!app) return null;

  const rawSpec = app.spec as Record<string, unknown>;
  const appSpec = AppSpecSchema.parse(rawSpec);
  const savedViews = SavedViewsConfigSchema.parse(
    appSpec.savedViews ?? { defaultView: "table", items: [] }
  );

  return { app, appSpec, rawSpec, savedViews };
}

async function updateSavedViews(
  appId: string,
  savedViews: SavedViewsConfig
): Promise<SavedViewActionResult> {
  const authCheck = await requireAppRole(appId, "EDITOR");
  if (!authCheck.authorized) return { success: false, error: authCheck.error };

  const current = await readSavedViews(appId);
  if (!current) return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };

  const nextSpec = {
    ...current.rawSpec,
    savedViews,
  };

  await prisma.appDefinition.update({
    where: { appId },
    data: { spec: nextSpec as unknown as Prisma.InputJsonValue },
  });
  revalidatePath(`/app/${appId}`);

  return { success: true, savedViews };
}

export async function saveSavedViewAction(
  appId: string,
  view: SavedView,
  makeDefault = false
): Promise<SavedViewActionResult> {
  try {
    if (!appId.trim()) return { success: false, error: "Thiếu mã ứng dụng" };
    const parsedView = SavedViewSchema.parse(view);
    const current = await readSavedViews(appId);
    if (!current) return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };

    const items = [
      ...current.savedViews.items.filter((item) => item.viewId !== parsedView.viewId),
      parsedView,
    ];
    const savedViews = {
      ...current.savedViews,
      items,
      defaultView: makeDefault
        ? parsedView.viewMode
        : current.savedViews.defaultView,
    };
    return updateSavedViews(appId, savedViews);
  } catch (error: unknown) {
    console.error("saveSavedViewAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể lưu chế độ xem",
    };
  }
}

export async function deleteSavedViewAction(
  appId: string,
  viewId: string
): Promise<SavedViewActionResult> {
  try {
    const current = await readSavedViews(appId);
    if (!current) return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };

    return updateSavedViews(appId, {
      ...current.savedViews,
      items: current.savedViews.items.filter((item) => item.viewId !== viewId),
    });
  } catch (error: unknown) {
    console.error("deleteSavedViewAction error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Không thể xóa chế độ xem",
    };
  }
}

export async function setDefaultSavedViewAction(
  appId: string,
  viewMode: ViewMode
): Promise<SavedViewActionResult> {
  try {
    const current = await readSavedViews(appId);
    if (!current) return { success: false, error: `Không tìm thấy ứng dụng ${appId}` };
    return updateSavedViews(appId, {
      ...current.savedViews,
      defaultView: viewMode,
    });
  } catch (error: unknown) {
    console.error("setDefaultSavedViewAction error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Không thể đặt chế độ xem mặc định",
    };
  }
}
