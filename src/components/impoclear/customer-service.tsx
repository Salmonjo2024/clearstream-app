import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileCheck2, Loader2, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { queueFor, comparisonSchema } from "@/lib/shipment-workflow";
import { checkDocuments, markReady } from "@/lib/shipments.functions";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { useWebMCP } from "use-webmcp-tool";
import type { WorkspaceData } from "@/lib/workspace-query";
import { PDFPicker, uploadDocuments } from "./shipment-uploads";

export function CustomerService({data,query=""}:{data:WorkspaceData;query?:string}) {
  const columns=[{id:"new",title:"New Shipment",tone:"info"},{id:"review",title:"Under Review",tone:"warning"},{id:"ready",title:"Ready for PIB",tone:"success"},{id:"missing",title:"Missing Document",tone:"danger"}];
  const rows=data.shipments.filter(s=>(s.shipment_no+(s.customers?.name??"")+(s.container_no??"")).toLowerCase().includes(query.toLowerCase()));
  const queued=columns.map(c=>({column:c,shipments:rows.filter(s=>queueFor(data.workflows.find(w=>w.shipment_id===s.id),data.pibs.some(p=>p.shipment_id===s.id))===c.id)}));
  useWebMCP({
    name: "list_service_queue_columns",
    description: "Read the four Customer Service columns on screen: New Shipment, Under Review, Ready for PIB, Missing Document.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool("list_service_queue_columns", () =>
      queued.map(q => `${q.column.title} (${q.shipments.length})\n${q.shipments.length === 0 ? "- kosong" : q.shipments.map(s => `  ${s.shipment_no} | ${s.customers?.name ?? "-"}`).join("\n")}`).join("\n\n")),
  });
  return <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4 animate-enter">{queued.map(({column:c,shipments})=>{
    return <section key={c.id} className="min-w-0"><div className="mb-4 flex items-center justify-between border-b pb-3"><h2 className="flex items-center gap-2 text-sm font-semibold"><span className={`stage-dot tone-${c.tone}`}/>{c.title}</h2><Badge variant="secondary">{shipments.length}</Badge></div><div className="space-y-3">{shipments.map(s=>{
      const w=data.workflows.find(w=>w.shipment_id===s.id), parsed=comparisonSchema.safeParse(w?.ai_result);
      const files=data.documents.filter(d=>d.shipment_id===s.id);
      return <article key={s.id} className="rounded-md border bg-card p-4"><p className="break-all text-sm font-bold text-info">{s.shipment_no}</p><p className="mt-2 break-words text-sm font-semibold">{s.customers?.name}</p><p className="mt-1 text-xs text-muted-foreground">{s.origin}</p>{w?.aju_number&&<p className="mt-3 break-all text-xs font-semibold">Aju {w.aju_number}</p>}<div className="mt-3 border-t pt-3"><p className="text-[10px] font-semibold uppercase text-muted-foreground">Status Checking AI</p><p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${w?.ai_status==="matched"?"text-success":w?.ai_status==="mismatch"?"text-danger":"text-muted-foreground"}`}>{w?.ai_status==="matched"&&<CheckCircle2 className="size-4"/>}{({matched:"Sukses · data cocok",mismatch:"Data tidak cocok",checking:"Sedang diperiksa",error:"Pemeriksaan gagal",unchecked:"Belum diperiksa"} as Record<string,string>)[w?.ai_status??"unchecked"]}</p>{parsed.success&&<><p className="mt-2 text-xs leading-5">{parsed.data.summary}</p>{parsed.data.checks.filter(x=>!x.matches).map((x,i)=><div key={i} className="mt-2 border-l-2 border-danger pl-2 text-xs"><strong>{x.field}</strong><p className="break-words text-muted-foreground">PIB: {x.draft??"Tidak terbaca"}</p><p className="break-words text-danger">Final: {x.final??"Tidak tersedia"}</p></div>)}</>}{w?.ai_status==="error"&&w.ai_result&&typeof w.ai_result==="object"&&"error" in w.ai_result&&<p className="mt-2 text-xs text-danger">{String(w.ai_result['error'])}</p>}</div><p className="my-3 text-xs text-muted-foreground">{files.length} dokumen tersimpan</p>{(data.canManage || c.id==="ready" || c.id==="missing")&&<DocumentActions shipmentId={s.id} workflow={w} canManage={data.canManage}/>}</article>;
    })}{!shipments.length&&<p className="py-8 text-center text-xs text-muted-foreground">Tidak ada shipment</p>}</div></section>;
  })}</div>;
}
function DocumentActions({shipmentId,workflow,canManage}:{shipmentId:string;workflow:WorkspaceData["workflows"][number]|undefined;canManage:boolean}) {
  const [open,setOpen]=useState(false),[files,setFiles]=useState<File[]>([]),[aju,setAju]=useState(workflow?.aju_number??""),[busy,setBusy]=useState(false);
  const final=workflow?.stage==="ready", qc=useQueryClient(),check=useServerFn(checkDocuments),ready=useServerFn(markReady);
  async function run(action:()=>Promise<unknown>,message:string) {setBusy(true);try{await action();toast.success(message);}catch(e){toast.error(e instanceof Error?e.message:"Proses gagal.");}finally{setBusy(false);await qc.invalidateQueries({queryKey:["shipment-workspace"]});}}
  return <div className="flex flex-wrap gap-2"><Dialog open={open} onOpenChange={v=>{if(!busy)setOpen(v)}}><DialogTrigger asChild><Button variant="outline" size="sm"><Upload/>{final?"Final Document":"Final Draft PIB"}</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>{final?"Upload Final Document":"Upload Final Draft PIB"}</DialogTitle></DialogHeader>{!final&&<label className="field-label">Nomor aju<Input value={aju} onChange={e=>setAju(e.target.value)}/></label>}<PDFPicker label={final?"Final Document PDF":"Final Draft PIB PDF"} files={files} onChange={setFiles} multiple={final}/><Button disabled={busy||!files.length||(!final&&!aju.trim())} onClick={()=>run(async()=>{await uploadDocuments(shipmentId,final?"final_document":"final_draft_pib",files,aju);setFiles([]);setOpen(false);},"Dokumen tersimpan.")}>{busy?<Loader2 className="animate-spin"/>:<Upload/>}Simpan dokumen</Button></DialogContent></Dialog>{!final&&workflow?.draft_document_id&&canManage&&<Button size="sm" disabled={busy} onClick={()=>run(()=>ready({data:shipmentId}),"Shipment masuk Ready for PIB.")}><FileCheck2/>Siap untuk CEISA</Button>}{final&&<Button size="sm" disabled={busy||workflow?.ai_status==="checking"} onClick={()=>run(()=>check({data:shipmentId}),"Pemeriksaan AI selesai.")}>{busy?<Loader2 className="animate-spin"/>:<Sparkles/>}Check AI</Button>}</div>;
}