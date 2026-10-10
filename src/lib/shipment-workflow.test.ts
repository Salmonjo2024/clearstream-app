import { describe, it as test } from "node:test";
import { strict as assert } from "node:assert";
const expect = (actual: unknown) => ({ toBe: (expected: unknown) => assert.equal(actual, expected) });
import { comparisonStatus, queueFor } from "./shipment-workflow";
describe("Customer Service queues", () => {
  test("created shipments without PIB appear in New Shipment", () => expect(queueFor(null, false)).toBe("new"));
  test("created PIB appears Under Review", () => expect(queueFor(null, true)).toBe("review"));
  test("final draft ready for submission appears Ready for PIB", () => expect(queueFor({stage:"ready", ai_status:"unchecked"}, true)).toBe("ready"));
  test("AI discrepancies move to Missing Document", () => expect(queueFor({stage:"ready", ai_status:"mismatch"}, true)).toBe("missing"));
  test("matching data gets success", () => expect(comparisonStatus({readable:true,summary:"",checks:[{field:"BL",draft:"A",final:"A",matches:true}]})).toBe("matched"));
  test("one mismatch prevents success", () => expect(comparisonStatus({readable:true,summary:"",checks:[{field:"BL",draft:"A",final:"B",matches:false}]})).toBe("mismatch"));
  test("unreadable or empty comparisons never pass", () => { expect(comparisonStatus({readable:false,summary:"",checks:[]})).toBe("mismatch"); expect(comparisonStatus({readable:true,summary:"",checks:[]})).toBe("mismatch"); });
});