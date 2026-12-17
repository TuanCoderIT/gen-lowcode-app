import type { ChatMessage, RequirementChatResponse } from "@/server/actions/requirementChatActions";
import { CopilotApprovalSchema } from "@/lib/schemas/appCopilotSchema";
import type {
  AppCopilotMessage,
  AppCopilotResponse,
} from "@/server/actions/appCopilotActions";

const COPILOT_DRAFT_KEY = "genlcdp_ba_copilot_draft_v1";
const APP_COPILOT_DRAFT_PREFIX = "genlcdp_app_copilot_draft_v1_";
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ

export interface CopilotDraft {
  initialPrompt: string;
  messages: ChatMessage[];
  quickReplies: string[];
  summary: RequirementChatResponse["summary"] | null;
  enrichedPrompt: string | null;
  updatedAt: number;
}

/**
 * Đọc bản nháp cuộc hội thoại AI BA Co-pilot từ localStorage (tự động hết hạn sau 24 giờ).
 */
export function loadCopilotDraft(): CopilotDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COPILOT_DRAFT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<CopilotDraft>;
    if (
      !parsed ||
      typeof parsed.initialPrompt !== "string" ||
      !Array.isArray(parsed.messages) ||
      typeof parsed.updatedAt !== "number"
    ) {
      window.localStorage.removeItem(COPILOT_DRAFT_KEY);
      return null;
    }

    if (Date.now() - parsed.updatedAt > DRAFT_TTL_MS) {
      window.localStorage.removeItem(COPILOT_DRAFT_KEY);
      return null;
    }

    return {
      initialPrompt: parsed.initialPrompt,
      messages: parsed.messages,
      quickReplies: Array.isArray(parsed.quickReplies) ? parsed.quickReplies : [],
      summary: parsed.summary ?? null,
      enrichedPrompt: parsed.enrichedPrompt ?? null,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

/**
 * Lưu tạm tiến trình hội thoại AI BA Co-pilot vào localStorage.
 */
export function saveCopilotDraft(draft: Omit<CopilotDraft, "updatedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const payload: CopilotDraft = {
      ...draft,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(COPILOT_DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage hoặc đầy bộ nhớ
  }
}

/**
 * Xóa bản nháp hội thoại AI BA Co-pilot khỏi localStorage.
 */
export function clearCopilotDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(COPILOT_DRAFT_KEY);
  } catch {
    // Bỏ qua lỗi storage
  }
}

export interface AppCopilotDraft {
  messages: AppCopilotMessage[];
  quickReplies: string[];
  proposedChange: AppCopilotResponse["proposedChange"] | null;
  updatedAt: number;
}

export function loadAppCopilotDraft(appId: string): AppCopilotDraft | null {
  if (typeof window === "undefined" || !appId) return null;
  try {
    const key = `${APP_COPILOT_DRAFT_PREFIX}${appId}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<AppCopilotDraft>;
    if (
      !parsed ||
      !Array.isArray(parsed.messages) ||
      typeof parsed.updatedAt !== "number"
    ) {
      window.localStorage.removeItem(key);
      return null;
    }

    if (Date.now() - parsed.updatedAt > DRAFT_TTL_MS) {
      window.localStorage.removeItem(key);
      return null;
    }

    return {
      messages: parsed.messages,
      quickReplies: Array.isArray(parsed.quickReplies) ? parsed.quickReplies : [],
      proposedChange: parsed.proposedChange && Array.isArray(parsed.proposedChange.preview) &&
        CopilotApprovalSchema.safeParse(parsed.proposedChange.approval).success ? parsed.proposedChange : null,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function saveAppCopilotDraft(
  appId: string,
  draft: Omit<AppCopilotDraft, "updatedAt">
): void {
  if (typeof window === "undefined" || !appId) return;
  try {
    const key = `${APP_COPILOT_DRAFT_PREFIX}${appId}`;
    const payload: AppCopilotDraft = {
      ...draft,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Bỏ qua lỗi storage
  }
}

export function clearAppCopilotDraft(appId: string): void {
  if (typeof window === "undefined" || !appId) return;
  try {
    window.localStorage.removeItem(`${APP_COPILOT_DRAFT_PREFIX}${appId}`);
  } catch {
    // Bỏ qua lỗi storage
  }
}

