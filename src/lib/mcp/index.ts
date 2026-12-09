import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listShipmentsTool from "./tools/list-shipments";
import getShipmentTool from "./tools/get-shipment";
import listServiceQueueTool from "./tools/list-service-queue";
import listPibAjuTool from "./tools/list-pib-aju";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "customlink-enterprise",
  title: "CustomLink Enterprise",
  version: "0.1.0",
  instructions:
    "CustomLink Enterprise customs clearance workspace. Read shipment status, the Customer Service workflow queues, and the PIB & Customs Aju list. Every result is limited to the records the signed-in user is allowed to see.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
    requireOAuthClientClaim: true,
  }),
  tools: [listShipmentsTool, getShipmentTool, listServiceQueueTool, listPibAjuTool],
});
