import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { after } from "next/server";
import { prisma } from "@/server/db/prisma";
import { isInternalHostname, isPrivateIpAddress } from "@/lib/security/privateAddress";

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
 * Chặn SSRF: webhookUrl nằm trong AppSpec (có thể do AI sinh từ prompt), nên không được phép
 * trỏ tới localhost, mạng nội bộ hay địa chỉ metadata đám mây của máy chủ.
 * Phân giải DNS và từ chối nếu bất kỳ địa chỉ nào thuộc dải nội bộ.
 */
export async function isSafeWebhookUrl(rawUrl: string): Promise<boolean> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password) return false;

  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (isPrivateIpAddress(hostname)) return false;
  if (isIP(hostname)) return true;
  if (isInternalHostname(hostname)) return false;

  try {
    const addresses = await lookup(hostname, { all: true });
    return addresses.length > 0 && addresses.every((entry) => !isPrivateIpAddress(entry.address));
  } catch {
    return false;
  }
}

/**
 * Gửi HTTP POST JSON tới webhookUrl với timeout 3000ms.
 * Bắt toàn bộ ngoại lệ để không làm gián đoạn luồng chính.
 */
export async function triggerWebhook(
  webhookUrl: string | undefined | null,
  payload: WebhookPayload
): Promise<void> {
  if (!webhookUrl || typeof webhookUrl !== "string") {
    return;
  }

  const trimmed = webhookUrl.trim();
  if (!(await isSafeWebhookUrl(trimmed))) {
    console.warn(`[Webhook] Bỏ qua URL không hợp lệ hoặc trỏ tới mạng nội bộ: ${trimmed}`);
    return;
  }

  try {
    await fetch(trimmed, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "GenLCDP-Webhook/1.0",
      },
      body: JSON.stringify(payload),
      redirect: "manual", // không đi theo chuyển hướng tới địa chỉ nội bộ
      signal: AbortSignal.timeout(3000),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.warn(`[Webhook] Không thể gửi tới ${trimmed}: ${msg}`);
  }
}

/**
 * Chạy tác vụ sau khi phản hồi đã gửi cho người dùng. Trên serverless, lời gọi fetch
 * không được chờ có thể bị dừng giữa chừng khi function kết thúc; `after` giữ function sống tới khi xong.
 */
function runAfterResponse(task: () => Promise<void>) {
  try {
    after(task);
  } catch {
    // Ngoài phạm vi request (script, test): chạy trực tiếp
    void task();
  }
}

/**
 * Helper kiểm tra appSpec trong CSDL và gửi webhook nếu đã cấu hình webhookUrl.
 * Việc gửi chạy sau khi phản hồi đã trả về, không làm chậm thao tác của người dùng.
 */
export async function triggerAppWebhook(
  appId: string,
  payload: Omit<WebhookPayload, "appId" | "timestamp">
): Promise<void> {
  const timestamp = new Date().toISOString();
  runAfterResponse(async () => {
    try {
      const app = await prisma.appDefinition.findUnique({
        where: { appId },
        select: { spec: true },
      });

      if (!app?.spec) return;

      const spec = app.spec as { webhookUrl?: string };
      if (spec.webhookUrl) {
        await triggerWebhook(spec.webhookUrl, { ...payload, appId, timestamp });
      }
    } catch (error: unknown) {
      console.warn("[Webhook] Lỗi khi truy vấn webhookUrl từ spec:", error);
    }
  });
}

