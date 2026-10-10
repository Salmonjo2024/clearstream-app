import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { pibWorkspaceRows } from "./pib-workspace";
import type { WorkspaceData } from "./workspace-query";

function fixture() {
  return {
    shipments: [{ id: "shipment-1" }, { id: "shipment-2" }],
    pibs: [{ id: "pib-1", shipment_id: "shipment-1", version: 1, created_at: "2026-10-09", pib_number: "PIB-1" }],
    workflows: [{ shipment_id: "shipment-1", aju_number: "00006920261010000001" }],
  } as unknown as Pick<WorkspaceData, "shipments" | "pibs" | "workflows">;
}

describe("PIB & Customs records", () => {
  it("shows the persisted Aju when a PIB exists", () => {
    const rows = pibWorkspaceRows(fixture());
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.aju, "00006920261010000001");
    assert.equal(rows[0]?.shipment.id, "shipment-1");
  });
  it("does not invent a PIB for a shipment or workflow without one", () => {
    assert.deepEqual(pibWorkspaceRows({ ...fixture(), pibs: [] }), []);
  });
  it("shows the latest PIB version only", () => {
    const data = fixture();
    const original = data.pibs[0];
    if (!original) throw new Error("Missing fixture");
    data.pibs.push({ ...original, id: "pib-2", version: 2 });
    const rows = pibWorkspaceRows(data);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.pib.id, "pib-2");
  });
  it("never presents a PIB number as an unverified Aju number", () => {
    assert.equal(pibWorkspaceRows({ ...fixture(), workflows: [] })[0]?.aju, null);
  });
});