import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileCheck2, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { WorkspaceData } from "@/lib/workspace-query";
import { pibWorkspaceRows } from "@/lib/pib-workspace";

const statuses: Record<string, string> = { draft: "Draft", submitted: "Submitted", accepted: "Accepted", rejected: "Rejected", need_revision: "Perlu revisi" };

export function PIBWorkspace({ data }: { data: WorkspaceData }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [refreshing, setRefreshing] = useState(false);
  const qc = useQueryClient();
  const rows = useMemo(() => pibWorkspaceRows(data), [data]);
  const filtered = rows.filter(row => (status === "all" || row.pib.status === status) &&
    [row.aju, row.pib.pib_number, row.shipment.shipment_no, row.shipment.customers?.name, row.shipment.bl_awb_no, row.shipment.container_no].join(" ").toLowerCase().includes(search.toLowerCase()));

  async function refresh() {
    setRefreshing(true);
    try { await qc.refetchQueries({ queryKey: ["shipment-workspace"], type: "active", }, { throwOnError: true }); }
    catch { toast.error("Daftar Aju belum dapat diperbarui. Silakan coba kembali."); }
    finally { setRefreshing(false); }
  }

  return <section className="min-w-0 space-y-5 animate-enter">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
      <div className="flex items-center gap-3"><FileCheck2 className="size-5 text-info"/><h2 className="section-title">Daftar Aju</h2><Badge variant="secondary">{rows.length}</Badge></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={refreshing} onClick={refresh}><RefreshCw className={refreshing ? "animate-spin" : ""}/>Perbarui daftar</Button>
        <Button asChild size="sm"><a href="https://incustoms.id/listaju" target="_blank" rel="noopener noreferrer"><ExternalLink/>Buka Incustoms</a></Button>
      </div>
    </div>
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-l-2 border-warning bg-warning-soft px-4 py-3 text-sm">
      <span className="font-semibold text-warning">Incustoms belum terhubung</span>
      <span className="text-muted-foreground">Daftar lokal · Belum tersinkron dengan Incustoms</span>
    </div>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="min-w-0 flex-1 text-xs font-semibold text-muted-foreground">Cari Aju<div className="relative mt-2"><Search className="input-icon"/><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nomor Aju, PIB, shipment, importir, BL..." className="pl-10"/></div></label>
      <label className="text-xs font-semibold text-muted-foreground">Status PIB<select value={status} onChange={e => setStatus(e.target.value)} className="select-field mt-2 w-full sm:w-44"><option value="all">Semua status</option>{Array.from(new Set(rows.map(r => r.pib.status))).map(s => <option key={s} value={s}>{statuses[s] ?? s}</option>)}</select></label>
    </div>
    <div className="overflow-hidden rounded-md border bg-background">
      <Table><TableHeader><TableRow>
        <TableHead>No.</TableHead><TableHead>Nomor Aju / PIB</TableHead><TableHead>Importir</TableHead><TableHead>Shipment / BL</TableHead><TableHead>Status PIB</TableHead><TableHead>Tanggal PIB</TableHead><TableHead>Nilai Pabean</TableHead>
      </TableRow></TableHeader><TableBody>
        {filtered.map(({ shipment, pib, aju }, i) => <TableRow key={pib.id}>
          <TableCell className="text-muted-foreground">{i + 1}</TableCell>
          <TableCell><p className="whitespace-nowrap font-mono text-xs font-semibold text-info">{aju ?? "Aju belum tercatat"}</p><p className="mt-1 whitespace-nowrap text-xs text-muted-foreground">PIB: {pib.pib_number ?? "—"} · v{pib.version}</p></TableCell>
          <TableCell className="min-w-40 font-medium">{shipment.customers?.name ?? "—"}</TableCell>
          <TableCell><p className="whitespace-nowrap text-sm font-medium">{shipment.shipment_no}</p><p className="mt-1 whitespace-nowrap text-xs text-muted-foreground">{shipment.bl_awb_no ?? "—"}</p></TableCell>
          <TableCell><Badge variant="outline">{statuses[pib.status] ?? pib.status}</Badge></TableCell>
          <TableCell className="whitespace-nowrap">{new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", year: "numeric" }).format(new Date(pib.created_at))}</TableCell>
          <TableCell className="whitespace-nowrap text-right font-medium">{shipment.currency} {new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(pib.customs_value ?? shipment.customs_value)}</TableCell>
        </TableRow>)}
        {!filtered.length && <TableRow><TableCell colSpan={7} className="h-44 text-center"><FileCheck2 className="mx-auto mb-3 size-7 text-muted-foreground"/><p className="font-semibold">{rows.length ? "Tidak ada Aju yang sesuai" : "Belum ada PIB tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">{rows.length ? "Tidak ada hasil untuk pencarian ini." : "Belum ada data PIB yang dapat diakses untuk akun ini."}</p></TableCell></TableRow>}
      </TableBody></Table>
    </div>
    <p className="text-xs text-muted-foreground">{filtered.length} dari {rows.length} PIB tercatat</p>
  </section>;
}