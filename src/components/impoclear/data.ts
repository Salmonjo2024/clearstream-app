export type Shipment = {
  id: string;
  shipment_no: string;
  lot_no: string | null;
  customer: string;
  status: string;
  customs_route: string;
  origin: string;
  eta: string;
  container_no: string | null;
  progress: number;
  risk: "normal" | "warning" | "critical";
};

export const demoShipments: Shipment[] = [
  { id: "1", shipment_no: "IC-2609-0842", lot_no: "LOT-2609-118", customer: "PT Nusantara Elektronik", status: "customs_processing", customs_route: "jalur_merah", origin: "Shenzhen, CN", eta: "16 Sep 2026", container_no: "EISU9284710", progress: 62, risk: "warning" },
  { id: "2", shipment_no: "IC-2609-0839", lot_no: "LOT-2609-115", customer: "PT Sinar Medika Indonesia", status: "pib_submitted", customs_route: "pending", origin: "Hamburg, DE", eta: "18 Sep 2026", container_no: "ONEU3912845", progress: 48, risk: "normal" },
  { id: "3", shipment_no: "IC-2609-0831", lot_no: "LOT-2609-109", customer: "PT Garuda Auto Parts", status: "sppb_issued", customs_route: "jalur_hijau", origin: "Nagoya, JP", eta: "14 Sep 2026", container_no: "MOLU7729102", progress: 79, risk: "normal" },
  { id: "4", shipment_no: "IC-2609-0827", lot_no: "LOT-2609-105", customer: "PT Nusantara Elektronik", status: "need_revision", customs_route: "pending", origin: "Busan, KR", eta: "21 Sep 2026", container_no: "KMTU6102834", progress: 25, risk: "warning" },
  { id: "5", shipment_no: "IC-2609-0819", lot_no: "LOT-2609-097", customer: "PT Sinar Medika Indonesia", status: "do_released", customs_route: "jalur_hijau", origin: "Singapore, SG", eta: "12 Sep 2026", container_no: "WHLU5519038", progress: 91, risk: "critical" },
  { id: "6", shipment_no: "IC-2609-0812", lot_no: "LOT-2609-091", customer: "PT Garuda Auto Parts", status: "document_complete", customs_route: "pending", origin: "Shanghai, CN", eta: "19 Sep 2026", container_no: "CSLU8201947", progress: 34, risk: "normal" },
];

export const monthlyData = [
  { month: "Apr", clearance: 82, target: 78 }, { month: "Mei", clearance: 96, target: 82 },
  { month: "Jun", clearance: 89, target: 84 }, { month: "Jul", clearance: 112, target: 90 },
  { month: "Agu", clearance: 104, target: 94 }, { month: "Sep", clearance: 121, target: 98 },
];

export const statusLabel: Record<string, string> = {
  draft: "Draft", submitted: "Submitted", need_revision: "Perlu Revisi", document_complete: "Dokumen Lengkap",
  pib_preparation: "Persiapan PIB", pib_submitted: "PIB Submitted", customs_processing: "Customs Processing",
  sppb_issued: "SPPB Terbit", do_released: "DO Released", pickup: "Pickup", delivered: "Delivered", closed: "Closed",
};
