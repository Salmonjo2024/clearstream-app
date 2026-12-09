import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_shipments",
  title: "List shipments",
  description:
    "List shipments the signed-in user may see, newest first. Call this before get_shipment so a real shipment id is used.",
  inputSchema: {
    status: z
      .enum([
        "draft",
        "submitted",
        "need_revision",
        "document_complete",
        "pib_preparation",
        "pib_submitted",
        "customs_processing",
        "sppb_issued",
        "do_released",
        "pickup",
        "delivered",
        "closed",
      ])
      .optional()
      .describe("Return only shipments in this customs status."),
    search: z
      .string()
      .trim()
      .max(120)
      .optional()
      .describe("Case-insensitive match on shipment number, container number or BL/AWB number."),
    limit: z.number().int().min(1).max(50).optional().describe("Maximum shipments to return. Defaults to 20."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (args, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Panggilan ini memerlukan token OAuth yang sudah diverifikasi.");
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("shipments")
      .select("id, shipment_no, status, customs_route, transport_mode, origin, destination, eta, container_no, bl_awb_no, customers(name)")
      .order("created_at", { ascending: false })
      .limit(args.limit ?? 20);
    if (args.status) query = query.eq("status", args.status);
    if (args.search) {
      const pattern = `%${args.search}%`;
      query = query.or(`shipment_no.ilike.${pattern},container_no.ilike.${pattern},bl_awb_no.ilike.${pattern}`);
    }
    const { data, error } = await query;
    if (error) throw new ToolError(error.message);
    const rows = (data ?? []).map((row) => ({
      id: row.id,
      shipment_no: row.shipment_no,
      customer: row.customers?.name ?? null,
      status: row.status,
      customs_route: row.customs_route,
      route: `${row.origin} -> ${row.destination}`,
      eta: row.eta ?? null,
      container_no: row.container_no ?? null,
      bl_awb_no: row.bl_awb_no ?? null,
    }));
    const text = rows.length === 0
      ? "Tidak ada shipment yang sesuai."
      : rows.map((r) => `${r.shipment_no} | ${r.customer ?? "-"} | ${r.status} | ETA ${r.eta ?? "TBD"} | id=${r.id}`).join("\n");
    return { content: [{ type: "text", text }], structuredContent: { shipments: rows, count: rows.length } };
  },
});
