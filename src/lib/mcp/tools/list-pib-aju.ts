import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { pibWorkspaceRows, type PibRow, type WorkflowAjuRow } from "@/lib/pib-workspace";

type ShipmentRow = { id: string; shipment_no: string; customers: { name: string } | null };
type PibDetailRow = PibRow & { status: string; customs_value: number | null };

export default defineTool({
  name: "list_pib_aju",
  title: "List PIB and Aju",
  description:
    "Read the PIB & Customs workspace list: the latest persisted PIB per accessible shipment together with its Aju number, as shown on the PIB & Customs page.",
  inputSchema: {
    limit: z.number().int().min(1).max(100).optional().describe("Maximum shipments scanned for PIB records. Defaults to 50."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Panggilan ini memerlukan token OAuth yang sudah diverifikasi.");
    const supabase = supabaseForUser(ctx);
    const [shipments, pibs, workflows] = await Promise.all([
      supabase.from("shipments").select("id, shipment_no, customers(name)").order("created_at", { ascending: false }).limit(limit ?? 50),
      supabase.from("pib_submissions").select("id, shipment_id, version, pib_number, status, customs_value, created_at"),
      supabase.from("shipment_workflow").select("shipment_id, aju_number"),
    ]);
    for (const part of [shipments, pibs, workflows]) if (part.error) throw new ToolError(part.error.message);

    const shipmentRows: ShipmentRow[] = shipments.data ?? [];
    const pibRows: PibDetailRow[] = pibs.data ?? [];
    const workflowRows: WorkflowAjuRow[] = workflows.data ?? [];
    const rows = pibWorkspaceRows({ shipments: shipmentRows, pibs: pibRows, workflows: workflowRows }).map((row) => ({
      shipment_id: row.shipment.id,
      shipment_no: row.shipment.shipment_no,
      customer: row.shipment.customers?.name ?? null,
      aju_number: row.aju,
      pib_number: row.pib.pib_number ?? null,
      pib_version: row.pib.version,
      pib_status: row.pib.status,
      customs_value: row.pib.customs_value,
      created_at: row.pib.created_at,
    }));
    const text = rows.length === 0
      ? "Belum ada PIB tercatat."
      : rows.map((r) => `${r.shipment_no} | Aju ${r.aju_number ?? "-"} | PIB ${r.pib_number ?? "-"} v${r.pib_version} | ${r.pib_status} | ${r.created_at}`).join("\n");
    return { content: [{ type: "text", text }], structuredContent: { pib_rows: rows, count: rows.length } };
  },
});
