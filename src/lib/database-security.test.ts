import { describe, it, before, after } from "node:test";
import { strict as assert } from "node:assert";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { portalLinks } from "./shipment-workflow";

// Real Auth, Data API and Storage API tests with disposable accounts only.
// All test customers, shipments, uploaded PDFs and accounts are removed.
type Client = SupabaseClient<Database>;
let admin: Client, a: Client, b: Client, staff: Client;
let uidA = "", uidB = "", uidStaff = "";
const createdUsers: string[] = [];
const pdf = new TextEncoder().encode("%PDF-1.4\nsecurity fixture\n%%EOF");
function client(key: string) {
  const url=process.env["SUPABASE_URL"];
  if(!url) throw Error("Test backend connection is required");
  return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
    const headers=new Headers(init?.headers);
    if(key.startsWith("sb_") && headers.get("Authorization")===`Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey",key);
    return fetch(input,{...init,headers});
  }}});
}
function ok<R extends {data:unknown;error:unknown}>(result:R):R["data"] { assert.equal(result.error,null); return result.data; }
function blocked(result:{error:{code?:string}|null}) { assert.equal(result.error?.code,"42501"); }
async function identity(publishable:string) {
  const email=`security-${crypto.randomUUID()}@example.com`,password=crypto.randomUUID()+"Aa1!";
  const user=ok(await admin.auth.admin.createUser({email,password,email_confirm:true})).user;
  if(!user) throw Error("Test account creation failed");
  createdUsers.push(user.id);
  const c=client(publishable);
  ok(await c.auth.signInWithPassword({email,password}));
  return {c,id:user.id};
}
async function fixture(run:(f:{ca:string;cb:string;sa:string;sb:string;path:string;pathB:string})=>Promise<void>) {
  const ca=crypto.randomUUID(),cb=crypto.randomUUID(),sa=crypto.randomUUID(),sb=crypto.randomUUID();
  const path=`${sa}/${crypto.randomUUID()}.pdf`,pathB=`${sb}/${crypto.randomUUID()}.pdf`;
  try {
    ok(await admin.from("customers").insert([{id:ca,name:"Security Test A"},{id:cb,name:"Security Test B"}]));
    ok(await admin.from("profiles").update({customer_id:ca}).eq("id",uidA));
    ok(await admin.from("profiles").update({customer_id:cb}).eq("id",uidB));
    ok(await admin.from("shipments").insert([{id:sa,shipment_no:`TEST-${sa}`,customer_id:ca,origin:"A",destination:"ID"},{id:sb,shipment_no:`TEST-${sb}`,customer_id:cb,origin:"B",destination:"ID"}]));
    ok(await a.storage.from("shipment-documents").upload(path,pdf,{contentType:"application/pdf"}));
    ok(await b.storage.from("shipment-documents").upload(pathB,pdf,{contentType:"application/pdf"}));
    await run({ca,cb,sa,sb,path,pathB});
  } finally {
    for(const shipment of [sa,sb]) {
      const files=ok(await admin.storage.from("shipment-documents").list(shipment,{limit:100}));
      if(files?.length) ok(await admin.storage.from("shipment-documents").remove(files.map(file=>`${shipment}/${file.name}`)));
      ok(await admin.from("audit_logs").delete().eq("shipment_id",shipment));
      ok(await admin.from("shipments").delete().eq("id",shipment));
      ok(await admin.from("audit_logs").delete().eq("entity_id",shipment));
    }
    ok(await admin.from("profiles").update({customer_id:null}).in("id",createdUsers));
    ok(await admin.from("customers").delete().in("id",[ca,cb]));
  }
}
async function register(actor:string,shipment:string,path:string,group="final_document",aju?:string) {
  return admin.rpc("register_shipment_document",{p_actor:actor,p_shipment:shipment,p_path:path,p_group:group,p_name:"test.pdf",p_batch:crypto.randomUUID(),...(aju ? {p_aju:aju}:{})});
}
describe("Security with real customer sessions and private files",()=>{
  before(async()=>{
    const service=process.env["SUPABASE_SERVICE_ROLE_KEY"],publishable=process.env["SUPABASE_PUBLISHABLE_KEY"];
    if(!service || !publishable) throw Error("Server and publishable test credentials are required");
    admin=client(service);
    const first=await identity(publishable),second=await identity(publishable),third=await identity(publishable);
    a=first.c;uidA=first.id;b=second.c;uidB=second.id;staff=third.c;uidStaff=third.id;
    ok(await admin.from("user_roles").insert({user_id:uidStaff,role:"admin"}));
  });
  after(async()=>{
    for(const id of createdUsers) {
      ok(await admin.from("audit_logs").delete().eq("user_id",id));
      ok(await admin.from("audit_logs").delete().eq("entity_id",id));
      ok(await admin.auth.admin.deleteUser(id));
    }
  });
  it("blocks open signup and non-admin invitations",async()=>{
    const signup=await a.auth.signUp({email:`blocked-${crypto.randomUUID()}@example.com`,password:crypto.randomUUID()+"Aa1!"});
    assert.equal(signup.error?.code,"signup_disabled");
    assert.ok((await a.auth.admin.inviteUserByEmail(`blocked-${crypto.randomUUID()}@example.com`)).error);
  });
  it("isolates shipments, documents, PIB, workflow and private file reads both ways",()=>fixture(async f=>{
    for(const [id,owner,path] of [[f.sa,uidA,f.path],[f.sb,uidB,f.pathB]]) {
      if(!id || !owner || !path) throw Error("Missing fixture");
      ok(await register(owner,id,path));
      ok(await admin.from("pib_submissions").insert({shipment_id:id,version:1}));
      ok(await admin.from("shipment_workflow").insert({shipment_id:id}));
    }
    for(const [c,own,other,ownPath,foreignPath] of [[a,f.sa,f.sb,f.path,f.pathB],[b,f.sb,f.sa,f.pathB,f.path]] as const) {
      assert.equal(ok(await c.from("shipments").select("id").eq("id",own))?.length,1);
      assert.equal(ok(await c.from("shipments").select("id").eq("id",other))?.length,0);
      for(const table of ["shipment_documents","pib_submissions","shipment_workflow"] as const) {
        assert.equal(ok(await c.from(table).select("shipment_id").eq("shipment_id",own))?.length,1);
        assert.equal(ok(await c.from(table).select("shipment_id").eq("shipment_id",other))?.length,0);
      }
      assert.ok(ok(await c.storage.from("shipment-documents").download(ownPath)));
      assert.ok((await c.storage.from("shipment-documents").download(foreignPath)).error);
    }
  }));
  it("blocks own customer_id changes and foreign profile edits while permitting own display name",()=>fixture(async f=>{
    blocked(await a.from("profiles").update({customer_id:f.cb}).eq("id",uidA));
    assert.equal(ok(await a.from("profiles").update({full_name:"Allowed"}).eq("id",uidA).select("id"))?.length,1);
    assert.equal(ok(await a.from("profiles").update({full_name:"Forbidden"}).eq("id",uidB).select("id"))?.length,0);
  }));
  it("allows admin customer association changes",()=>fixture(async f=>{
    const rows=ok(await staff.from("profiles").update({customer_id:f.ca}).eq("id",uidB).select("customer_id"));
    assert.equal(rows?.[0]?.customer_id,f.ca);
  }));
  it("denies customer updates to own and foreign shipments",()=>fixture(async f=>{
    assert.equal(ok(await a.from("shipments").update({origin:"Forbidden"}).in("id",[f.sa,f.sb]).select("id"))?.length,0);
  }));
  it("allows staff edits but requires server-only status changes with actor audit",()=>fixture(async f=>{
    assert.equal(ok(await staff.from("shipments").update({origin:"Allowed"}).eq("id",f.sb).select("id"))?.length,1);
    blocked(await staff.from("shipments").update({status:"submitted"}).eq("id",f.sa));
    blocked(await staff.rpc("set_shipment_status",{p_actor:uidStaff,p_shipment:f.sa,p_status:"submitted"}));
    ok(await admin.rpc("set_shipment_status",{p_actor:uidStaff,p_shipment:f.sa,p_status:"submitted"}));
    const shipment=ok(await admin.from("shipments").select("status").eq("id",f.sa).single());
    assert.ok(shipment);
    assert.equal(shipment.status,"submitted");
    const audit=ok(await admin.from("audit_logs").select("user_id,new_data").eq("entity_id",f.sa).eq("action","UPDATE").order("created_at",{ascending:false}).limit(1));
    assert.equal(audit?.[0]?.user_id,uidStaff);
    const data=audit?.[0]?.new_data;
    assert.ok(data && typeof data==="object" && "status" in data);
    assert.equal(data['status'],"submitted");
  }));
  it("prevents uploader overwrite/deletion and allows new revisions only in own customer",()=>fixture(async f=>{
    assert.ok((await a.storage.from("shipment-documents").upload(f.path,pdf,{contentType:"application/pdf",upsert:true})).error);
    const removed=await a.storage.from("shipment-documents").remove([f.path]);
    assert.ok(removed.error || removed.data?.length===0);
    assert.ok(ok(await a.storage.from("shipment-documents").download(f.path)));
    assert.ok((await a.storage.from("shipment-documents").upload(`${f.sb}/forbidden.pdf`,pdf,{contentType:"application/pdf"})).error);
    ok(await a.storage.from("shipment-documents").upload(`${f.sa}/revision.pdf`,pdf,{contentType:"application/pdf"}));
  }));
  it("revokes direct document and audit inserts including forged foreign records",()=>fixture(async f=>{
    for(const id of [f.sa,f.sb]) blocked(await a.from("shipment_documents").insert({shipment_id:id,document_type:"final_document",file_name:"forged.pdf",uploaded_by:uidA}));
    blocked(await a.from("audit_logs").insert({user_id:uidA,action:"forged",entity_type:"shipments"}));
  }));
  it("rejects foreign registration and customer draft/status writes at privileged boundary",()=>fixture(async f=>{
    blocked(await register(uidB,f.sa,f.path));
    blocked(await register(uidA,f.sa,f.path,"final_draft_pib","AJU-1"));
    blocked(await admin.rpc("set_shipment_status",{p_actor:uidA,p_shipment:f.sa,p_status:"submitted"}));
  }));
  it("creates atomic consecutive PIB versions, immutable files, workflow and audit",()=>fixture(async f=>{
    const p1=`${f.sa}/v1.pdf`,p2=`${f.sa}/v2.pdf`,p3=`${f.sa}/v3.pdf`;
    for(const path of [p1,p2,p3]) ok(await staff.storage.from("shipment-documents").upload(path,pdf,{contentType:"application/pdf"}));
    ok(await register(uidStaff,f.sa,p1,"final_draft_pib","AJU-1"));
    // Concurrent revisions are serialized by the shipment row lock.
    const revisions=await Promise.all([register(uidStaff,f.sa,p2,"final_draft_pib","AJU-2"),register(uidStaff,f.sa,p3,"final_draft_pib","AJU-3")]);
    revisions.forEach(ok);
    ok(await register(uidStaff,f.sa,p2,"final_draft_pib","AJU-2"));
    assert.deepEqual(ok(await admin.from("pib_submissions").select("version").eq("shipment_id",f.sa).order("version"))?.map(r=>r.version),[1,2,3]);
    assert.equal(ok(await admin.from("shipment_documents").select("id").eq("shipment_id",f.sa))?.length,3);
    const workflow=ok(await admin.from("shipment_workflow").select("stage,aju_number,draft_document_id").eq("shipment_id",f.sa).single());
    assert.ok(workflow);
    assert.equal(workflow.stage,"review");
    const latest=ok(await admin.from("pib_submissions").select("pib_number").eq("shipment_id",f.sa).order("version",{ascending:false}).limit(1));
    assert.equal(workflow.aju_number,latest?.[0]?.pib_number);
    assert.ok(workflow.draft_document_id);
    assert.equal(ok(await admin.from("audit_logs").select("id").eq("shipment_id",f.sa).eq("entity_type","pib_submissions").eq("user_id",uidStaff))?.length,3);
  }));
  it("rolls back document and audit if a later PIB version write fails",()=>fixture(async f=>{
    const path=`${f.sa}/rollback.pdf`;
    ok(await staff.storage.from("shipment-documents").upload(path,pdf,{contentType:"application/pdf"}));
    ok(await admin.from("pib_submissions").insert({shipment_id:f.sa,version:2147483647}));
    const before=ok(await admin.from("audit_logs").select("id").eq("shipment_id",f.sa))?.length;
    assert.equal((await register(uidStaff,f.sa,path,"final_draft_pib","AJU-FAIL")).error?.code,"22003");
    assert.equal(ok(await admin.from("shipment_documents").select("id").eq("shipment_id",f.sa))?.length,0);
    assert.equal(ok(await admin.from("shipment_workflow").select("shipment_id").eq("shipment_id",f.sa))?.length,0);
    assert.equal(ok(await admin.from("audit_logs").select("id").eq("shipment_id",f.sa))?.length,before);
  }));
  it("uses HTTPS for Incustoms",()=>assert.equal(portalLinks.incustoms,"https://incustoms.id/dashboard"));
});
