import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { documentGroups } from "./shipment-workflow";
export { inviteUser } from "./admin-invitations.functions";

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
  // Caller-scoped reads above authorize the operation; the service-only RPC
  // rechecks ownership and commits document, PIB version, workflow and audit together.
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const result=await supabaseAdmin.rpc("register_shipment_document",{p_actor:context.userId,p_shipment:shipment.id,p_group:data.group,p_path:data.path,p_name:data.name,p_batch:data.batch,...(data.aju ? {p_aju:data.aju} : {})});
  if(result.error) throw new Error(result.error.message);
  return result.data;
});
export const changeShipmentStatus = createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.object({shipmentId:z.string().uuid(),status:z.enum(["draft","submitted","need_revision","document_complete","pib_preparation","pib_submitted","customs_processing","sppb_issued","do_released","pickup","delivered","closed"])})).handler(async({data,context})=>{
  const {data:roles,error}=await context.supabase.from("user_roles").select("role").eq("user_id",context.userId);
  if(error || !roles?.some(r=>["admin","cs","pib","customs","operations"].includes(r.role))) throw new Error("Akses staf diperlukan.");
  const {data:shipment}=await context.supabase.from("shipments").select("id").eq("id",data.shipmentId).single();
  if(!shipment) throw new Error("Shipment tidak dapat diakses.");
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const result=await supabaseAdmin.rpc("set_shipment_status",{p_actor:context.userId,p_shipment:shipment.id,p_status:data.status});
  if(result.error) throw new Error(result.error.message);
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