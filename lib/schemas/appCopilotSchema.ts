import { z } from "zod";

// Keep Gemini's response schema flat. The server validates metadata against AppSpec.
export const CopilotOperationSchema = z.strictObject({
  operation: z.enum(["update_app", "add_entity", "update_entity", "add_field", "update_field", "rename_options"]),
  entityName: z.string().optional(),
  fieldName: z.string().optional(),
  changesJson: z.string(),
});

export const CopilotProposalSchema = z.strictObject({
  title: z.string(),
  summary: z.string(),
  operations: z.array(CopilotOperationSchema),
});

export const CopilotApprovalSchema = z.strictObject({
  baseUpdatedAt: z.iso.datetime(),
  operations: z.array(CopilotOperationSchema.extend({
    changesJson: z.string().min(2).max(20_000),
  })).min(1).max(20),
});

export type CopilotApproval = z.infer<typeof CopilotApprovalSchema>;

export type CopilotProposal = {
  title: string;
  summary: string;
  preview: string[];
  approval: CopilotApproval;
};
