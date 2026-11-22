type LogLevel = "INFO" | "WARN" | "ERROR";

interface LogPayload {
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  error?: {
    name?: string;
    message: string;
    stack?: string;
    digest?: string;
  };
  timestamp: string;
}

/**
 * Gửi thông báo sự cố tới Webhook (hỗ trợ tự động Discord, Slack, Logtail, Axiom, hoặc dịch vụ giám sát)
 * Chạy hoàn toàn non-blocking, timeout 3s để không cản trở luồng chính.
 */
async function sendToMonitoringWebhook(payload: LogPayload): Promise<void> {
  const webhookUrl = process.env.MONITORING_WEBHOOK_URL || process.env.LOG_WEBHOOK_URL;
  if (!webhookUrl || typeof webhookUrl !== "string") return;

  const trimmedUrl = webhookUrl.trim();
  if (!trimmedUrl.startsWith("http://") && !trimmedUrl.startsWith("https://")) return;

  try {
    let body: Record<string, unknown>;

    // 1. Tự động định dạng payload nếu là Discord Webhook
    if (trimmedUrl.includes("discord.com/api/webhooks")) {
      const errorDetail = payload.error?.message ? `\n> **Chi tiết:** ${payload.error.message}` : "";
      const digest = payload.error?.digest ? `\n> **Mã lỗi (Digest):** \`${payload.error.digest}\`` : "";
      const contextStr = payload.context ? `\n> **Ngữ cảnh:** \`${JSON.stringify(payload.context)}\`` : "";

      body = {
        content: `🚨 **[GenLCDP ${payload.level}]** ${payload.message}${errorDetail}${digest}${contextStr}\n> ⏱️ **Thời gian:** ${payload.timestamp}`,
      };
    }
    // 2. Tự động định dạng payload nếu là Slack Webhook
    else if (trimmedUrl.includes("hooks.slack.com")) {
      const errorDetail = payload.error?.message ? `\n• *Chi tiết:* ${payload.error.message}` : "";
      const digest = payload.error?.digest ? `\n• *Digest:* \`${payload.error.digest}\`` : "";

      body = {
        text: `🚨 *[GenLCDP ${payload.level}]* ${payload.message}${errorDetail}${digest}\n• *Thời gian:* ${payload.timestamp}`,
      };
    }
    // 3. Chuẩn JSON cho Logtail / Axiom / Custom Webhook
    else {
      body = {
        source: "GenLCDP-App",
        environment: process.env.NODE_ENV || "development",
        text: `[${payload.level}] ${payload.message}`,
        ...payload,
      };
    }

    fetch(trimmedUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(3000),
    }).catch(() => {
      // Bỏ qua lỗi gửi webhook giám sát để tránh loop
    });
  } catch {
    // Không ném lỗi ra ngoài
  }
}

function formatConsoleOutput(payload: LogPayload): void {
  const timeStr = payload.timestamp;
  const prefix = `[${timeStr}] [${payload.level}]`;

  if (payload.level === "ERROR") {
    console.error(
      `${prefix} ${payload.message}`,
      payload.context ? JSON.stringify(payload.context) : "",
      payload.error?.stack || payload.error?.message || ""
    );
  } else if (payload.level === "WARN") {
    console.warn(
      `${prefix} ${payload.message}`,
      payload.context ? JSON.stringify(payload.context) : ""
    );
  } else {
    console.log(
      `${prefix} ${payload.message}`,
      payload.context ? JSON.stringify(payload.context) : ""
    );
  }
}

export const logger = {
  info(message: string, context?: Record<string, unknown>): void {
    const payload: LogPayload = {
      level: "INFO",
      message,
      context,
      timestamp: new Date().toISOString(),
    };
    formatConsoleOutput(payload);
  },

  warn(message: string, context?: Record<string, unknown>): void {
    const payload: LogPayload = {
      level: "WARN",
      message,
      context,
      timestamp: new Date().toISOString(),
    };
    formatConsoleOutput(payload);
  },

  error(
    message: string,
    error?: unknown,
    context?: Record<string, unknown>
  ): void {
    let errorDetails: LogPayload["error"] | undefined;
    if (error instanceof Error) {
      errorDetails = {
        name: error.name,
        message: error.message,
        stack: error.stack,
        digest: "digest" in error ? String((error as { digest?: string }).digest) : undefined,
      };
    } else if (typeof error === "string") {
      errorDetails = { message: error };
    } else if (error) {
      errorDetails = { message: JSON.stringify(error) };
    }

    const payload: LogPayload = {
      level: "ERROR",
      message,
      context,
      error: errorDetails,
      timestamp: new Date().toISOString(),
    };

    formatConsoleOutput(payload);
    sendToMonitoringWebhook(payload);
  },
};

/**
 * Helper ghi nhận exception tập trung từ client hoặc server components
 */
export function captureException(
  error: unknown,
  context?: Record<string, unknown>
): void {
  const msg = error instanceof Error ? error.message : "Uncaught exception";
  logger.error(msg, error, context);
}

