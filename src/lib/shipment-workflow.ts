import { z } from "zod";

export const comparisonSchema = z.object({
  readable: z.boolean(),
  summary: z.string(),
  checks: z.array(z.object({ field: z.string(), draft: z.string().nullable(), final: z.string().nullable(), matches: z.boolean() })),
});
export type Comparison = z.infer<typeof comparisonSchema>;
export function comparisonStatus(result: Comparison) {
  return result.readable && result.checks.length > 0 && result.checks.every(c => c.matches) ? "matched" : "mismatch";
}
export function queueFor(workflow: { stage: string; ai_status: string } | null | undefined, hasPib: boolean) {
  if (workflow?.ai_status === "mismatch") return "missing";
  if (workflow?.stage === "ready") return "ready";
  if (hasPib || workflow?.stage === "review") return "review";
  return "new";
}
export const portalLinks = { unoportal: "https://unoportal.id/automation/ocean-clearance/create-lot", incustoms: "https://incustoms.id/dashboard" };
export const documentGroups = ["unoportal_bl", "incustoms_document", "final_draft_pib", "final_document"] as const;