import type { WorkspaceData } from "./workspace-query";

// One current PIB per accessible shipment; only persisted records establish creation.
export function pibWorkspaceRows(data: Pick<WorkspaceData, "shipments" | "pibs" | "workflows">) {
  return data.shipments.flatMap(shipment => {
    const pib = data.pibs.filter(p => p.shipment_id === shipment.id)
      .sort((a, b) => b.version - a.version || b.created_at.localeCompare(a.created_at))[0];
    if (!pib) return [];
    const workflow = data.workflows.find(w => w.shipment_id === shipment.id);
    return [{ shipment, pib, aju: workflow?.aju_number ?? null }];
  });
}