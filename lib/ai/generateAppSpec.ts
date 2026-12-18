import { generateText, type LanguageModel } from "ai";
import type { GoogleLanguageModelOptions } from "@ai-sdk/google";
import { z } from "zod";
import { AppSpecSchema, type AppSpec } from "@/lib/schemas/appSpecSchema";

// Prompt notation only. Keep the shape/enums derived from the runtime contract,
// without verbose JSON Schema keywords, descriptions or repeated constraints.
function compactShape(schema: unknown): string {
  if (!schema || typeof schema !== "object") return "unknown";
  const node = schema as Record<string, unknown>;
  if (Array.isArray(node.enum)) return node.enum.map((value) => JSON.stringify(value)).join("|");
  if ("const" in node) return JSON.stringify(node.const);
  if (Array.isArray(node.anyOf)) return `(${node.anyOf.map(compactShape).join("|")})`;
  if (Array.isArray(node.oneOf)) return `(${node.oneOf.map(compactShape).join("|")})`;
  if (node.type === "object") {
    const required = Array.isArray(node.required) ? node.required : [];
    const properties = node.properties && typeof node.properties === "object" ? node.properties : {};
    return `{${Object.entries(properties).map(([key, value]) => `${key}${required.includes(key) ? "" : "?"}:${compactShape(value)}`).join(",")}}`;
  }
  if (node.type === "array") return `Array<${compactShape(node.items)}>`;
  return typeof node.type === "string" ? node.type : "unknown";
}

export function appSpecJsonSystemPrompt(): string {
  return `Return one complete AppSpec JSON object only. No Markdown, commentary or mockData.
Shape notation: ? means optional; | means alternatives; Array<T> means a JSON array.
Omit unused optional properties, never fill them with null. Server applies defaults and validates constraints.
For entities[].business.actions[], set allowBatch:false or omit allowBatch whenever related or stockAdjustment is present; keep those effects and run the action on one record.
allowBatch:true is valid only for actions whose updates affect their own selected record, with neither related nor stockAdjustment.
${compactShape(z.toJSONSchema(AppSpecSchema, { io: "input", unrepresentable: "any" }))}`;
}

export function parseAppSpecText(text: string): AppSpec {
  const trimmed = text.trim();
  // Accept only a complete JSON document or a single surrounding code fence.
  // Never fish an arbitrary object out of prose or execute generated content.
  const fenced = /^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```$/i.exec(trimmed);
  const value: unknown = JSON.parse(fenced ? fenced[1].trim() : trimmed);
  const result = AppSpecSchema.safeParse(value);
  if (!result.success) throw result.error;
  return result.data;
}

function errorDetails(error: unknown, depth = 0): Record<string, unknown> {
  if (!(error instanceof Error)) return { message: String(error) };
  return {
    name: error.name,
    message: error.message,
    ...("statusCode" in error ? { statusCode: error.statusCode } : {}),
    ...("code" in error ? { code: error.code } : {}),
    ...(error.cause && depth < 3 ? { cause: errorDetails(error.cause, depth + 1) } : {}),
  };
}

/** Retry JSON/semantic validation or timeout once, with a fresh per-call signal. */
export async function generateAppSpecText({
  model,
  prompt,
  timeoutMs = 60_000,
  validateSpec,
}: {
  model: LanguageModel;
  prompt: string;
  timeoutMs?: number;
  /** Synchronous server-side normalization and semantic validation, before saving. */
  validateSpec?: (spec: AppSpec) => AppSpec;
}): Promise<AppSpec> {
  const system = appSpecJsonSystemPrompt();
  const modelId = typeof model === "string" ? model : model.modelId;
  const requestId = crypto.randomUUID();
  const googleOptions = { thinkingConfig: { thinkingLevel: "low" } } satisfies GoogleLanguageModelOptions;
  let feedback = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const abortSignal = AbortSignal.timeout(timeoutMs);
    const started = Date.now();
    const context = { requestId, model: modelId, attempt: attempt + 1, timeoutMs };
    const promptChars = prompt.length + feedback.length;
    console.info("[AppSpecAI:start]", {
      ...context, systemChars: system.length, promptChars,
      estimatedInputTokens: Math.ceil((system.length + promptChars) / 4), thinkingLevel: "low", maxRetries: 0,
    });
    let phase = "request";
    let candidate: AppSpec | undefined;
    try {
      const result = await generateText({
        model,
        system,
        prompt: prompt + feedback,
        maxRetries: 0,
        abortSignal,
        providerOptions: { google: googleOptions },
      });
      phase = "parse";
      candidate = parseAppSpecText(result.text);
      phase = "semantic";
      const spec = validateSpec ? validateSpec(candidate) : candidate;
      console.info("[AppSpecAI:success]", {
        ...context, elapsedMs: Date.now() - started, outputChars: result.text.length,
        finishReason: result.finishReason, usage: result.usage,
      });
      return spec;
    } catch (error) {
      const invalid = (phase === "parse" && (error instanceof SyntaxError || error instanceof z.ZodError))
        || (phase === "semantic" && error instanceof Error);
      const timedOut = abortSignal.aborted;
      console.error("[AppSpecAI:failure]", {
        ...context, phase, elapsedMs: Date.now() - started, timedOut,
        error: errorDetails(error), ...(timedOut ? { abortReason: errorDetails(abortSignal.reason) } : {}),
      });
      if (!invalid && !timedOut) throw error;
      if (attempt === 1) throw new Error(timedOut
        ? "AI xử lý quá thời gian cho phép sau hai lần thử. Vui lòng thử lại."
        : "AI chưa trả về cấu trúc ứng dụng hợp lệ sau hai lần thử. Vui lòng thử lại.", { cause: error });
      if (timedOut) continue;
      const details = error instanceof z.ZodError
        ? error.issues.slice(0, 8).map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ")
        : phase === "semantic" && error instanceof Error ? error.message : "Invalid JSON syntax";
      feedback = `\n\nThe previous response failed server validation: ${details}\nGenerate the COMPLETE JSON object again, correcting these errors. Preserve unrelated requirements and existing identifiers. Return JSON only.${candidate ? `\nPrevious candidate JSON:\n${JSON.stringify(candidate)}` : ""}`;
    }
  }
  throw new Error("Không thể tạo cấu trúc ứng dụng.");
}
