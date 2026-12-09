// Structural input so the dashboard query and the agent-facing tools build the
// same rows from the same persisted records.
export type PibRow = {
  id: string;
  shipment_id: string;
  version: number;
  created_at: string;
  pib_number: string | null;
};

export type WorkflowAjuRow = {
  shipment_id: string;
  aju_number: string | null;
};

// One current PIB per accessible shipment; only persisted records establish creation.
export function pibWorkspaceRows<S extends { id: string }, P extends PibRow, W extends WorkflowAjuRow>(data: {
  shipments: readonly S[];
  pibs: readonly P[];
  workflows: readonly W[];
}) {
  return data.shipments.flatMap(shipment => {
    const pib = data.pibs.filter(p => p.shipment_id === shipment.id)
      .sort((a, b) => b.version - a.version || b.created_at.localeCompare(a.created_at))[0];
    if (!pib) return [];
    const workflow = data.workflows.find(w => w.shipment_id === shipment.id);
    return [{ shipment, pib, aju: workflow?.aju_number ?? null }];
  });
}
