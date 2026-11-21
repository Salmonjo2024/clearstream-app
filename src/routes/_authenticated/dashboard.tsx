import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/impoclear/workspace";
import { workspaceQuery } from "@/lib/workspace-query";

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({context}) => context.queryClient.ensureQueryData(workspaceQuery()),
  head: () => ({ meta: [
    { title: "Operations Dashboard — CustomLink Enterprise" },
    { name: "description", content: "Dashboard operasional customs clearance, PIB, CEISA, delivery order, dan shipment tracking." },
    { property: "og:title", content: "Operations Dashboard — CustomLink Enterprise" },
    { property: "og:description", content: "Kelola workflow customs clearance impor end-to-end dalam satu workspace." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Workspace,
});
