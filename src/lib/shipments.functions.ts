import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { documentGroups } from "./shipment-workflow";

export const workspaceData = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({context}) => {
  const [shipments, customers, documents, workflows, pibs, roles] = await Promise.all([
    context.supabase.from("shipments").select("*, customers(name)").order("created_at",{ascending:false}),
    context.supabase.from("customers").select("id,name").order("name"),
    context.supabase.from("shipment_documents").select("*").order("uploaded_at",{ascending:false}),
    context.supabase.from("shipment_workflow").select("*"),
    context.supabase.from("pib_submissions").select("*"),
    context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
  ]);
  for (const response of [shipments, customers, documents, workflows, pibs, roles]) if(response.error) throw new Error(response.error.message);
  return {shipments:shipments.data ?? [], customers:customers.data ?? [], documents:documents.data ?? [], workflows:workflows.data ?? [], pibs:pibs.data ?? [], canManage:roles.data?.some(r=>["admin","pib","cs"].includes(r.role)) ?? false};
});
export const createShipment = createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.object({customerId:z.string().uuid(),origin:z.string().trim().min(1).max(200),destination:z.string().trim().min(1).max(200),mode:z.enum(["Ocean","Air"]),eta:z.string(),container:z.string().max(100)})).handler(async ({data,context})=>{
  const no=`IC-${new Date().toISOString().slice(2,10).replaceAll("-","")}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
  const result=await context.supabase.from("shipments").insert({shipment_no:no,customer_id:data.customerId,origin:data.origin,destination:data.destination,transport_mode:data.mode,eta:data.eta||null,container_no:data.container||null,created_by:context.userId}).select().single();
  if(result.error) throw new Error(result.error.message);
  return result.data;
});
export const registerDocument = createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.object({shipmentId:z.string().uuid(),group:z.enum(documentGroups),path:z.string().max(500),name:z.string().min(1).max(200),aju:z.string().max(100).optional(),batch:z.string().uuid()})).handler(async ({data,context})=>{
  const {data:shipment}=await context.supabase.from("shipments").select("id").eq("id",data.shipmentId).single();
  if(!shipment || !data.path.startsWith(`${shipment.id}/`)) throw new Error("Shipment tidak dapat diakses.");
  if(data.group==="final_draft_pib") {
    const {data:roles}=await context.supabase.from("user_roles").select("role").eq("user_id",context.userId);
    if(!roles?.some(r=>["admin","pib","cs"].includes(r.role))) throw new Error("Hanya tim CS/PIB yang dapat menyiapkan draft PIB.");
    if(!data.aju?.trim()) throw new Error("Nomor aju wajib diisi.");
  }
  const {data:file,error:fileError}=await context.supabase.storage.from("shipment-documents").download(data.path);
  if(fileError || !file || file.size===0 || file.size>20*1024*1024) throw new Error("Dokumen tidak tersedia atau melebihi 20 MB.");
  if(await file.slice(0,5).text()!=="%PDF-") throw new Error("Dokumen harus berupa PDF yang valid.");
  const result=await context.supabase.from("shipment_documents").insert({shipment_id:shipment.id,document_type:data.group,file_name:data.name,storage_path:data.path,uploaded_by:context.userId,notes:data.batch}).select().single();
  if(result.error) throw new Error(result.error.message);
  // Elevated writes are restricted to verified workflow transitions, never client-supplied AI results.
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  if(data.group==="final_draft_pib") {
    const pib=await supabaseAdmin.from("pib_submissions").insert({shipment_id:shipment.id,pib_number:data.aju ?? null,status:"draft",submitted_by:context.userId});
    if(pib.error) throw new Error(pib.error.message);
    const w=await supabaseAdmin.from("shipment_workflow").upsert({shipment_id:shipment.id,stage:"review",aju_number:data.aju ?? null,draft_document_id:result.data.id,ai_status:"unchecked",ai_result:null,checked_at:null});
    if(w.error) throw new Error(w.error.message);
  } else if(data.group==="final_document") {
    const w=await supabaseAdmin.from("shipment_workflow").update({ai_status:"unchecked",ai_result:null,checked_at:null}).eq("shipment_id",shipment.id);
    if(w.error) throw new Error(w.error.message);
  }
  return result.data;
});
export const markReady = createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.string().uuid()).handler(async({data,context})=>{
  const {data:roles}=await context.supabase.from("user_roles").select("role").eq("user_id",context.userId);
  if(!roles?.some(r=>["admin","cs","pib"].includes(r.role))) throw new Error("Akses tim CS/PIB diperlukan.");
  const {data:w}=await context.supabase.from("shipment_workflow").select("*").eq("shipment_id",data).single();
  if(!w?.draft_document_id) throw new Error("Unggah Final Draft PIB terlebih dahulu.");
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const r=await supabaseAdmin.from("shipment_workflow").update({stage:"ready"}).eq("shipment_id",data);
  if(r.error) throw new Error(r.error.message);
  return {ok:true};
});
export const checkDocuments = createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.string().uuid()).handler(async({data,context})=>{
  const {compareShipmentDocuments}=await import("./ai/check-documents.server");
  return compareShipmentDocuments(context.supabase,context.userId,data);
});