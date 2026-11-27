import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, Loader2, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { createShipment, registerDocument } from "@/lib/shipments.functions";
import { portalLinks, type documentGroups } from "@/lib/shipment-workflow";
import type { WorkspaceData } from "@/lib/workspace-query";

export async function uploadDocuments(shipmentId:string,group:typeof documentGroups[number],files:File[],aju?:string) {
  const batch=crypto.randomUUID();
  for(const file of files) {
    if(file.size===0 || file.size>20*1024*1024 || await file.slice(0,5).text()!=="%PDF-") throw new Error("Pilih file PDF valid, maksimal 20 MB per file.");
    const path=`${shipmentId}/${crypto.randomUUID()}.pdf`;
    const {error}=await supabase.storage.from("shipment-documents").upload(path,file,{contentType:"application/pdf"});
    if(error) throw new Error(error.message);
     // Files are append-only, including failed registrations; never delete a
     // file on an ambiguous response because the transaction may have committed.
     await registerDocument({data:{shipmentId,group,path,name:file.name,...(aju ? {aju} : {}),batch}});
  }
}
export function PDFPicker({label,files,onChange,multiple=false}:{label:string;files:File[];onChange:(files:File[])=>void;multiple?:boolean}) {
  return <div className="space-y-2"><label className="field-label">{label}<Input aria-label={label} type="file" accept="application/pdf,.pdf" multiple={multiple} onChange={e=>onChange(Array.from(e.target.files ?? []))}/></label>{files.map((f,i)=><div key={`${f.name}-${i}`} className="flex min-w-0 items-center gap-2 text-xs"><FileText className="size-4 shrink-0 text-info"/><span className="min-w-0 flex-1 break-all">{f.name}</span><Button type="button" variant="ghost" size="icon" className="size-6" aria-label={`Hapus ${f.name}`} onClick={()=>onChange(files.filter((_,index)=>index!==i))}><X/></Button></div>)}</div>;
}
export function CreateShipmentDialog({customers}:{customers:WorkspaceData["customers"]}) {
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[createdId,setCreatedId]=useState<string|null>(null);
  const [form,setForm]=useState({customerId:"",origin:"",destination:"",mode:"Ocean" as "Ocean"|"Air",eta:"",container:""});
  const [bl,setBl]=useState<File[]>([]),[support,setSupport]=useState<File[]>([]);
  const create=useServerFn(createShipment), qc=useQueryClient();
  async function submit(e:React.FormEvent) {
    e.preventDefault();setBusy(true);
    try {
      const shipmentId=createdId ?? (await create({data:form})).id;
      setCreatedId(shipmentId);
      await uploadDocuments(shipmentId,"unoportal_bl",bl); setBl([]);
      await uploadDocuments(shipmentId,"incustoms_document",support); setSupport([]);
      toast.success("Shipment dan dokumen tersimpan.");setOpen(false);setCreatedId(null);setForm({customerId:"",origin:"",destination:"",mode:"Ocean",eta:"",container:""});
    } catch(e) {toast.error(e instanceof Error?e.message:"Shipment gagal disimpan.");}
    finally {setBusy(false);await qc.invalidateQueries({queryKey:["shipment-workspace"]});}
  }
  return <Dialog open={open} onOpenChange={v=>{if(!busy)setOpen(v)}}><DialogTrigger asChild><Button size="sm"><Plus/><span className="hidden sm:inline">Create Shipment</span></Button></DialogTrigger><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Create Shipment</DialogTitle></DialogHeader><form onSubmit={submit} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><label className="field-label">Customer<select aria-label="Customer" required disabled={!!createdId} className="select-field" value={form.customerId} onChange={e=>setForm({...form,customerId:e.target.value})}><option value="">Pilih customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="field-label">Mode<select className="select-field" value={form.mode} onChange={e=>setForm({...form,mode:e.target.value as "Ocean"|"Air"})}><option>Ocean</option><option>Air</option></select></label><label className="field-label">Origin<Input required value={form.origin} onChange={e=>setForm({...form,origin:e.target.value})}/></label><label className="field-label">Destination<Input required value={form.destination} onChange={e=>setForm({...form,destination:e.target.value})}/></label><label className="field-label">ETA<Input type="date" value={form.eta} onChange={e=>setForm({...form,eta:e.target.value})}/></label><label className="field-label">Container / BL<Input value={form.container} onChange={e=>setForm({...form,container:e.target.value})}/></label></div><div className="border-t pt-4"><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Unoportal</h3><Button asChild variant="outline" size="sm"><a href={portalLinks.unoportal} target="_blank" rel="noopener noreferrer">Buka portal<ExternalLink/></a></Button></div><PDFPicker label="Upload PDF BL — Unoportal" files={bl} onChange={setBl}/></div><div className="border-t pt-4"><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Incustoms</h3><Button asChild variant="outline" size="sm"><a href={portalLinks.incustoms} target="_blank" rel="noopener noreferrer">Buka portal<ExternalLink/></a></Button></div><PDFPicker label="Upload BL & dokumen lainnya — Incustoms" files={support} onChange={setSupport} multiple/><p className="mt-2 text-xs text-warning">Belum terkirim ke portal · API belum tersedia</p></div>{!customers.length&&<p className="text-sm text-warning">Akun belum terhubung ke customer. Hubungi administrator.</p>}<div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={()=>setOpen(false)}>Batal</Button><Button disabled={busy||!customers.length}>{busy?<Loader2 className="animate-spin"/>:<Upload/>}{createdId?"Simpan dokumen":"Buat shipment"}</Button></div></form></DialogContent></Dialog>;
}