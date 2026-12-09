import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { queueFor } from "@/lib/shipment-workflow";

const COLUMNS = [
  { id: "new", title: "New Shipment" },
  { id: "review", title: "Under Review" },
  { id: "ready", title: "Ready for PIB" },
  { id: "missing", title: "Missing Document" },
] as const;

export default defineTool({
  name: "list_service_queue",
  title: "List customer service queue",
  description:
    "Read the four Customer Service queues (New Shipment, Under Review, Ready for PIB, Missing Document) as the app computes them from persisted workflow, PIB and AI check state.",
  inputSchema: {
    limit: z.number().int().min(1).max(100).optional().describe("Maximum shipments per queue. Defaults to 25."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Panggilan ini memerlukan token OAuth yang sudah diverifikasi.");
    const supabase = supabaseForUser(ctx);
    const [shipments, workflows, pibs] = await Promise.all([
      supabase
        .from("shipments")
        .select("id, shipment_no, status, customers(name)")
        .order("created_at", { ascending: false })
        .limit(limit ?? 25),
      supabase.from("shipment_workflow").select("shipment_id, stage, aju_number, ai_status"),
      supabase.from("pib_submissions").select("shipment_id, version"),
    ]);
    for (const part of [shipments, workflows, pibs]) if (part.error) throw new ToolError(part.error.message);

    const rows = (shipments.data ?? []).map((shipment) => {
      const workflow = (workflows.data ?? []).find((w) => w.shipment_id === shipment.id);
      const hasPib = (pibs.data ?? []).some((p) => p.shipment_id === shipment.id);
      return {
        id: shipment.id,
        shipment_no: shipment.shipment_no,
        customer: shipment.customers?.name ?? null,
        status: shipment.status,
        aju_number: workflow?.aju_number ?? null,
        ai_status: workflow?.ai_status ?? "unchecked",
        queue: queueFor(workflow ?? null, hasPib),
      };
    });

    const queues = COLUMNS.map((column) => {
      const items = rows.filter((row) => row.queue === column.id);
      return { id: column.id, title: column.title, count: items.length, shipments: items };
    });
    const text = queues
      .map((queue) => `${queue.title} (${queue.count})\n${queue.shipments.length === 0 ? "- kosong" : queue.shipments.map((s) => `  ${s.shipment_no} | ${s.customer ?? "-"} | aju=${s.aju_number ?? "-"} | ai=${s.ai_status}`).join("\n")}`)
      .join("\n\n");
    return { content: [{ type: "text", text }], structuredContent: { queues } };
  },
});
