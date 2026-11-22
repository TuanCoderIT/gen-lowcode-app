import type { Workflow } from "@/lib/schemas/appSpecSchema";

export interface TransitionResult {
  allowed: boolean;
  reason?: string;
}

export function canTransition(
  workflow: Workflow | undefined,
  fromStatus: string,
  toStatus: string
): TransitionResult {
  if (!workflow) return { allowed: true };
  if (fromStatus === toStatus) return { allowed: true };

  const transition = workflow.transitions.find(
    (item) => item.from === fromStatus && item.to === toStatus
  );

  if (transition) {
    return {
      allowed: true,
      reason: transition.conditionNote,
    };
  }

  return {
    allowed: false,
    reason: `Không thể chuyển từ "${fromStatus || "Chưa có trạng thái"}" sang "${toStatus}" theo workflow hiện tại.`,
  };
}
