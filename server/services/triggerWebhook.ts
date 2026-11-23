import { prisma } from "@/server/db/prisma";

export type WebhookPayload = {
  event: "RECORD_CREATED" | "RECORD_UPDATED" | "RECORD_DELETED" | "STATUS_CHANGED";
  appId: string;
  entityName: string;
  recordId?: string;
  data: Record<string, unknown>;
  timestamp: string;
  actorRole?: string;
};

/**
 * Gửi HTTP POST JSON tới webhookUrl với AbortSignal timeout 3000ms.
 * Chạy hoàn toàn non-blocking, bắt toàn bộ ngoại lệ để không làm gián đoạn luồng chính.
 */
export async function triggerWebhook(
  webhookUrl: string | undefined | null,
  payload: WebhookPayload
): Promise<void> {
  if (!webhookUrl || typeof webhookUrl !== "string") {
    return;
  }

  const trimmed = webhookUrl.trim();
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return;
  }

  try {
    // Non-blocking fetch với timeout 3s
    fetch(trimmed, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "GenLCDP-Webhook/1.0",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    }).catch((error: unknown) => {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`[Webhook] Không thể gửi tới ${trimmed}: ${msg}`);
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.warn(`[Webhook Error] Bắt lỗi khi khởi chạy gửi webhook: ${msg}`);
  }
}

/**
 * Helper kiểm tra appSpec trong CSDL và gửi webhook nếu đã cấu hình webhookUrl.
 */
export async function triggerAppWebhook(
  appId: string,
  payload: Omit<WebhookPayload, "appId" | "timestamp">
): Promise<void> {
  try {
    const app = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { spec: true },
    });

    if (!app?.spec) return;

    const spec = app.spec as { webhookUrl?: string };
    if (spec.webhookUrl) {
      await triggerWebhook(spec.webhookUrl, {
        ...payload,
        appId,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error: unknown) {
    console.warn("[Webhook] Lỗi khi truy vấn webhookUrl từ spec:", error);
  }
}

