import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { queueFor } from "@/lib/shipment-workflow";

const AI_LABEL: Record<string, string> = {
  matched: "Sukses - data cocok",
  mismatch: "Data tidak cocok",
  checking: "Sedang diperiksa",
  error: "Pemeriksaan gagal",
  unchecked: "Belum diperiksa",
};

const QUEUE_LABEL: Record<string, string> = {
  new: "New Shipment",
  review: "Under Review",
  ready: "Ready for PIB",
  missing: "Missing Document",
};

export default defineTool({
  name: "get_shipment",
  title: "Get shipment detail",
  description:
    "Read one shipment's customs status, workflow stage, AI document-check result, latest PIB version and stored documents. Accepts a shipment id or a shipment number.",
  inputSchema: {
    reference: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .describe("Shipment id (uuid) from list_shipments, or a shipment number such as IC-2609-0839."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ reference }, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Panggilan ini memerlukan token OAuth yang sudah diverifikasi.");
    const supabase = supabaseForUser(ctx);
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reference);
    const columns =
      "id, shipment_no, status, customs_route, transport_mode, origin, destination, eta, container_no, bl_awb_no, goods_description, customs_value, currency, customers(name)";
    const lookup = supabase.from("shipments").select(columns);
    const { data: shipment, error } = isUuid
      ? await lookup.eq("id", reference).maybeSingle()
      : await lookup.eq("shipment_no", reference).maybeSingle();
    if (error) throw new ToolError(error.message);
    if (!shipment) throw new ToolError(`Shipment "${reference}" tidak ditemukan atau tidak dapat diakses.`);

    const [workflow, documents, pibs] = await Promise.all([
      supabase
        .from("shipment_workflow")
        .select("stage, aju_number, ai_status, checked_at")
        .eq("shipment_id", shipment.id)
        .maybeSingle(),
      supabase
        .from("shipment_documents")
        .select("file_name, document_type, status, uploaded_at")
        .eq("shipment_id", shipment.id)
        .order("uploaded_at", { ascending: false })
        .limit(20),
      supabase
        .from("pib_submissions")
        .select("version, pib_number, status, customs_value, created_at")
        .eq("shipment_id", shipment.id)
        .order("version", { ascending: false })
        .limit(1),
    ]);
    for (const part of [workflow, documents, pibs]) if (part.error) throw new ToolError(part.error.message);

    const pib = pibs.data?.[0] ?? null;
    const queue = queueFor(workflow.data ?? null, Boolean(pib));
    const files = (documents.data ?? []).map((file) => ({
      file_name: file.file_name,
      document_type: file.document_type,
      status: file.status,
      uploaded_at: file.uploaded_at,
    }));
    const detail = {
      id: shipment.id,
      shipment_no: shipment.shipment_no,
      customer: shipment.customers?.name ?? null,
      status: shipment.status,
      customs_route: shipment.customs_route,
      transport_mode: shipment.transport_mode,
      route: `${shipment.origin} -> ${shipment.destination}`,
      eta: shipment.eta ?? null,
      container_no: shipment.container_no ?? null,
      bl_awb_no: shipment.bl_awb_no ?? null,
      goods_description: shipment.goods_description ?? null,
      customs_value: shipment.customs_value,
      currency: shipment.currency,
      queue: QUEUE_LABEL[queue] ?? queue,
      aju_number: workflow.data?.aju_number ?? null,
      ai_status: workflow.data?.ai_status ?? "unchecked",
      ai_status_label: AI_LABEL[workflow.data?.ai_status ?? "unchecked"] ?? "Belum diperiksa",
      ai_checked_at: workflow.data?.checked_at ?? null,
      latest_pib: pib ? { version: pib.version, pib_number: pib.pib_number ?? null, status: pib.status, customs_value: pib.customs_value } : null,
      documents: files,
    };
    const text = [
      `${detail.shipment_no} - ${detail.customer ?? "-"}`,
      `Status: ${detail.status} | Jalur: ${detail.customs_route} | Queue: ${detail.queue}`,
      `Rute: ${detail.route} | ETA: ${detail.eta ?? "TBD"} | Container: ${detail.container_no ?? "-"}`,
      `Aju: ${detail.aju_number ?? "-"} | Checking AI: ${detail.ai_status_label}`,
      `PIB: ${detail.latest_pib ? `v${detail.latest_pib.version} ${detail.latest_pib.pib_number ?? ""}`.trim() : "belum ada"}`,
      `Dokumen: ${files.length}`,
    ].join("\n");
    return { content: [{ type: "text", text }], structuredContent: { shipment: detail } };
  },
});
