import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => { throw redirect({ to: "/auth", search: { next: "" } }); },
  head: () => ({ meta: [
    { title: "CustomLink Enterprise — Customs Clearance" },
    { name: "description", content: "Portal operasional customs clearance dan logistics management impor Indonesia." },
    { property: "og:title", content: "CustomLink Enterprise — Customs Clearance" },
    { property: "og:description", content: "Visibilitas workflow impor dari dokumen hingga delivery." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => null,
});
