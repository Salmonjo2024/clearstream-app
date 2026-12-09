import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { workspaceQuery } from "@/lib/workspace-query";
import { CreateShipmentDialog } from "./shipment-uploads";
import { CustomerService } from "./customer-service";
import { InviteUserDialog } from "./invite-user";
import { PIBWorkspace } from "./pib-workspace";
import { pibWorkspaceRows } from "@/lib/pib-workspace";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle, Bell, Building2, CalendarDays,
  ChevronRight, Clock3, Container, FileCheck2, FileText,
  Gauge, LayoutDashboard, Menu, MoreHorizontal, PackageCheck, PanelLeftClose, Plus, Search,
  Send, Settings, ShieldCheck, ShipWheel, Sparkles, Truck, Users, X, Zap,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/stores/workspace";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { useWebMCP } from "use-webmcp-tool";
import { demoShipments, monthlyData, statusLabel, type Shipment } from "./data";

const nav = [
  { group: "COMMAND CENTER", items: [{ id: "overview", label: "Executive Overview", icon: LayoutDashboard }, { id: "shipments", label: "All Shipments", icon: Container, count: 28 }] },
  { group: "WORKSPACES", items: [{ id: "cs", label: "Customer Service", icon: Users, count: 4 }, { id: "pib", label: "PIB & Customs", icon: FileCheck2, count: 7 }, { id: "customs", label: "CEISA Simulator", icon: Zap }, { id: "operations", label: "DO & Operations", icon: Truck, count: 3 }] },
  { group: "CONTROL", items: [{ id: "exceptions", label: "Exceptions", icon: AlertTriangle, count: 5 }, { id: "settings", label: "Master Data", icon: Settings }] },
] as const;

type View = "overview" | "shipments" | "cs" | "pib" | "customs" | "operations" | "exceptions";
const statusClass: Record<string,string> = { customs_processing:"status-info", pib_submitted:"status-info", sppb_issued:"status-success", do_released:"status-success", document_complete:"status-success", need_revision:"status-warning" };

export function Workspace() {
  const navigate = useNavigate();
  const { view, setView, sidebarOpen, toggleSidebar, closeSidebar } = useWorkspace();
  const [query,setQuery] = useState("");
  const {data} = useSuspenseQuery(workspaceQuery());
  const shipments: Shipment[] = data.shipments.map(s=>({...s,customer:s.customers?.name??"",eta:s.eta??"TBD",risk:"normal"}));
  const title = ({ overview:"Executive Overview", shipments:"All Shipments", cs:"Customer Service Workspace", pib:"PIB & Customs Workspace", customs:"CEISA 4.0 Simulator", operations:"DO & Operations", exceptions:"Exception Control" } as Record<string,string>)[view] ?? "Executive Overview";
  const filtered = useMemo(()=>shipments.filter(s => (s.shipment_no+s.customer+s.container_no).toLowerCase().includes(query.toLowerCase())),[shipments,query]);

  const sections = ["overview","shipments","cs","pib","customs","operations","exceptions"] as const;

  useWebMCP({
    name: "list_shipments_on_screen",
    description: "List the shipments currently matching the workspace search box.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool("list_shipments_on_screen", () =>
      filtered.length === 0
        ? "Tidak ada shipment yang cocok."
        : filtered.map(s => `${s.shipment_no} | ${s.customer} | ${statusLabel[s.status] ?? s.status} | ETA ${s.eta} | ${s.container_no ?? "-"}`).join("\n")),
  });

  useWebMCP({
    name: "search_shipments",
    description: "Type into the workspace search box to narrow the shipment list. Pass an empty string to clear the search.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Text to search for: shipment number, customer name or container number." } },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { untrustedContentHint: true },
    execute: ({ query: text }: { query: string }) => runWebMCPTool("search_shipments", () => {
      if (typeof text !== "string") throw new Error("query harus berupa teks.");
      setQuery(text);
      return text.trim() ? `Mencari "${text}".` : "Pencarian dikosongkan.";
    }),
  });

  useWebMCP({
    name: "open_workspace_section",
    description: "Open a workspace section: overview, shipments, cs, pib, customs, operations, or exceptions.",
    inputSchema: {
      type: "object",
      properties: { section: { type: "string", enum: [...sections], description: "Which workspace section to open." } },
      required: ["section"],
      additionalProperties: false,
    },
    execute: ({ section }: { section: string }) => runWebMCPTool("open_workspace_section", () => {
      if (!(sections as readonly string[]).includes(section)) throw new Error("Bagian tidak dikenal; pilih overview, shipments, cs, pib, customs, operations, atau exceptions.");
      setView(section as View);
      return `Membuka bagian ${section}.`;
    }),
  });

  async function signOut(){ await supabase.auth.signOut(); navigate({to:"/auth", search:{next:""}}); }


  return <div className="min-h-screen bg-workspace">
    {sidebarOpen && <Button variant="ghost" className="fixed inset-0 z-30 h-auto w-auto rounded-none bg-overlay lg:hidden" onClick={closeSidebar} aria-label="Tutup navigasi" />}
    <aside className={`sidebar lg:translate-x-0 ${sidebarOpen?"translate-x-0":"-translate-x-full"}`}>
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
        <div className="flex items-center gap-3"><div className="brand-mark"><ShipWheel/></div><p className="font-display font-bold">CustomLink Enterprise</p></div>
        <Button variant="ghost" size="icon" className="text-sidebar-foreground lg:hidden" onClick={closeSidebar}><X/></Button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {nav.map(section=><div key={section.group} className="mb-6"><p className="px-3 pb-2 text-[10px] font-semibold text-sidebar-foreground/40">{section.group}</p>{section.items.map(item=>{const Icon=item.icon; const selectable=item.id!=="settings"; return <Button variant="ghost" key={item.id} onClick={()=>selectable&&setView(item.id as View)} className={`nav-item ${view===item.id?"nav-item-active":""}`}><Icon/><span>{item.label}</span>{"count" in item&&<span className="nav-count">{item.id === "pib" ? pibWorkspaceRows(data).length : item.count}</span>}</Button>})}</div>)}
      </nav>
      <div className="border-t border-sidebar-border p-3"><Button variant="ghost" onClick={signOut} className="h-auto w-full justify-start gap-3 p-2 text-left"><div className="flex size-9 items-center justify-center rounded-md bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">AD</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">Admin Demo</p><p className="truncate text-xs text-sidebar-foreground/50">Administrator</p></div><ChevronRight className="size-4"/></Button></div>
    </aside>
    <div className="lg:pl-64">
      <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
        <Button variant="ghost" size="icon" onClick={toggleSidebar} className="lg:hidden"><Menu/></Button>
        <div className="relative hidden max-w-md flex-1 md:block"><Search className="input-icon"/><Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari shipment, container, customer..." className="border-0 bg-muted pl-10 shadow-none"/></div>
        <div className="ml-auto flex items-center gap-2"><div className="hidden items-center gap-2 rounded-md border px-3 py-2 text-xs text-muted-foreground sm:flex"><span className="size-2 rounded-full bg-success"/>Systems operational</div><Button variant="ghost" size="icon" aria-label="Notifikasi" className="relative"><Bell/><span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-danger"/></Button><InviteUserDialog/><CreateShipmentDialog customers={data.customers}/></div>
      </header>
      <main className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Tuesday, 15 September 2026</p><h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1></div><div className="flex items-center gap-2"><Button variant="outline" size="sm"><CalendarDays/> 30 hari</Button><Button variant="outline" size="sm"><PanelLeftClose/> Ekspor</Button></div></div>
        {view==="overview"&&<Overview shipments={shipments}/>} {view==="shipments"&&<ShipmentTable shipments={filtered}/>} {view==="cs"&&<CustomerService data={data} query={query}/>} {view==="pib"&&<PIBWorkspace data={data}/>} {view==="customs"&&<CustomsSimulator/>} {view==="operations"&&<Operations/>} {view==="exceptions"&&<Exceptions/>}
      </main>
    </div>
  </div>;
}

function Overview({shipments}:{shipments:Shipment[]}) {
  const kpis=[
    {label:"Active shipments",value:"28",delta:"+12.5%",icon:Container,tone:"info"},
    {label:"Pending customs",value:"7",delta:"3 perlu aksi",icon:Clock3,tone:"warning"},
    {label:"SLA compliance",value:"94.2%",delta:"+2.8%",icon:Gauge,tone:"success"},
    {label:"Demurrage risk",value:"3",delta:"Rp 42,8 jt",icon:AlertTriangle,tone:"danger"},
  ];
  return <div className="space-y-6 animate-enter">
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{kpis.map(({label,value,delta,icon:Icon,tone})=><div className="metric-card" key={label}><div className={`metric-icon tone-${tone}`}><Icon/></div><div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{label}</p><div className="mt-1 flex items-end gap-2"><strong className="font-display text-2xl">{value}</strong><span className={`metric-delta tone-${tone}`}>{delta}</span></div></div></div>)}</section>
    <section className="panel p-5"><div className="mb-5 flex items-center justify-between"><div><h2 className="section-title">Clearance pipeline</h2><p className="section-subtitle">28 shipment aktif di seluruh workflow</p></div><Button variant="ghost" size="sm">Lihat semua <ChevronRight/></Button></div><div className="pipeline">{[["Intake",4,"info"],["Doc Review",5,"warning"],["PIB",7,"info"],["Customs",6,"danger"],["DO & Pickup",3,"success"],["Delivery",3,"success"]].map(([label,count,tone],i)=><div className="pipeline-stage" key={String(label)}><div className="flex items-center justify-between"><span className={`stage-dot tone-${tone}`}/><span className="text-[10px] text-muted-foreground">0{i+1}</span></div><strong className="mt-6 block font-display text-2xl">{count}</strong><span className="text-xs text-muted-foreground">{label}</span></div>)}</div></section>
    <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
      <div className="panel p-5"><div className="mb-3 flex items-center justify-between"><div><h2 className="section-title">Monthly clearance</h2><p className="section-subtitle">Shipment selesai vs target</p></div><Badge variant="outline">YTD 604</Badge></div><div className="h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthlyData}><defs><linearGradient id="clearance" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--chart-2)" stopOpacity={.3}/><stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)"/><XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11}/><YAxis tickLine={false} axisLine={false} fontSize={11}/><Tooltip/><Area type="monotone" dataKey="clearance" stroke="var(--chart-2)" strokeWidth={2} fill="url(#clearance)"/><Area type="monotone" dataKey="target" stroke="var(--muted-foreground)" strokeDasharray="4 4" fill="transparent"/></AreaChart></ResponsiveContainer></div></div>
      <div className="panel p-5"><h2 className="section-title">Customs route</h2><p className="section-subtitle">Distribusi 30 hari terakhir</p><div className="mt-4 grid grid-cols-[1fr_140px] items-center"><div className="space-y-4">{[["Jalur Hijau","72%","success"],["Jalur Merah","21%","danger"],["Pending","7%","warning"]].map(([a,b,c])=><div key={a}><div className="flex justify-between text-sm"><span className="flex items-center gap-2"><span className={`stage-dot tone-${c}`}/>{a}</span><strong>{b}</strong></div></div>)}</div><div className="h-40"><ResponsiveContainer><PieChart><Pie data={[{v:72,c:"var(--success)"},{v:21,c:"var(--danger)"},{v:7,c:"var(--warning)"}]} dataKey="v" innerRadius={43} outerRadius={62} paddingAngle={3}>{["a","b","c"].map((x,i)=><Cell key={x} fill={["var(--success)","var(--danger)","var(--warning)"][i]}/>)}</Pie></PieChart></ResponsiveContainer></div></div></div>
    </section>
    <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]"><ShipmentTable shipments={shipments.slice(0,5)} compact/><Alerts/></section>
  </div>;
}

function ShipmentTable({shipments,compact=false}:{shipments:Shipment[];compact?:boolean}) { return <div className="panel overflow-hidden"><div className="flex items-center justify-between border-b px-5 py-4"><div><h2 className="section-title">{compact?"Priority shipments":"Shipment registry"}</h2><p className="section-subtitle">{compact?"Perlu perhatian hari ini":`${shipments.length} shipment ditemukan`}</p></div><Button variant="ghost" size="icon"><MoreHorizontal/></Button></div><Table><TableHeader><TableRow><TableHead className="pl-5">Shipment</TableHead><TableHead>Customer</TableHead><TableHead>Status</TableHead><TableHead>Route</TableHead><TableHead>ETA</TableHead><TableHead className="pr-5">Progress</TableHead></TableRow></TableHeader><TableBody>{shipments.map(s=><TableRow key={s.id} className="cursor-pointer"><TableCell className="pl-5"><p className="font-semibold text-info">{s.shipment_no}</p><p className="text-xs text-muted-foreground">{s.container_no}</p></TableCell><TableCell><p className="max-w-44 truncate font-medium">{s.customer}</p><p className="text-xs text-muted-foreground">{s.origin}</p></TableCell><TableCell><span className={`status-pill ${statusClass[s.status]}`}>{statusLabel[s.status]}</span></TableCell><TableCell>{s.customs_route==="jalur_hijau"?<span className="route-label text-success">HIJAU</span>:s.customs_route==="jalur_merah"?<span className="route-label text-danger">MERAH</span>:<span className="text-xs text-muted-foreground">—</span>}</TableCell><TableCell className="text-sm">{s.eta}</TableCell><TableCell className="pr-5"><div className="flex min-w-24 items-center gap-2"><Progress value={s.progress} className="h-1.5"/><span className="text-xs font-semibold">{s.progress}%</span></div></TableCell></TableRow>)}</TableBody></Table></div> }

function Alerts(){return <div className="panel p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="section-title">Exception alerts</h2><p className="section-subtitle">5 issue aktif</p></div><span className="size-2 rounded-full bg-danger animate-pulse"/></div><div className="space-y-3">{[["Demurrage risk","IC-2609-0819 · 4 jam tersisa","critical"],["Inspection pending","IC-2609-0842 · Jadwal belum ada","high"],["Document discrepancy","IC-2609-0827 · COO perlu revisi","medium"]].map(([title,sub,tone])=><div className="alert-row" key={title}><div className={`alert-stripe tone-${tone}`}/><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{title}</p><p className="truncate text-xs text-muted-foreground">{sub}</p></div><ChevronRight className="size-4 text-muted-foreground"/></div>)}</div><Button variant="outline" size="sm" className="mt-4 w-full">Buka exception center</Button></div>}

function CustomsSimulator(){const [route,setRoute]=useState("jalur_hijau");const [running,setRunning]=useState(false);function simulate(){setRunning(true);setTimeout(()=>{setRoute(Math.random()>.55?"jalur_merah":"jalur_hijau");setRunning(false);toast.success("Respons CEISA berhasil dibuat")},900)}return <div className="grid gap-6 xl:grid-cols-[1fr_360px] animate-enter"><div className="panel p-6"><div className="flex items-center gap-3"><div className="metric-icon tone-info"><Zap/></div><div><h2 className="section-title">CEISA response generator</h2><p className="section-subtitle">Lingkungan simulator · Tidak terhubung ke sistem produksi</p></div></div><div className="mt-8 grid gap-4 sm:grid-cols-2"><label className="field-label">Shipment<Input defaultValue="IC-2609-0839"/></label><label className="field-label">Response scenario<select value={route} onChange={e=>setRoute(e.target.value)} className="select-field"><option value="jalur_hijau">Jalur Hijau</option><option value="jalur_merah">Jalur Merah</option><option value="spjm">SPJM</option><option value="npd">NPD</option><option value="assessment">Assessment</option><option value="sppb">SPPB</option><option value="sppf">SPPF</option></select></label></div><div className="mt-5 rounded-md border bg-muted/40 p-4 font-mono text-xs leading-6 text-muted-foreground">POST /ceisa/v4/customs-response<br/>{`{ "shipment": "IC-2609-0839", "route": "${route.toUpperCase()}" }`}</div><Button className="mt-5" onClick={simulate} disabled={running}><Zap className={running?"animate-pulse":""}/>{running?"Generating response...":"Generate customs response"}</Button></div><div className="panel p-6"><p className="text-xs font-semibold uppercase text-muted-foreground">Latest response</p><div className={`mt-5 rounded-md p-5 text-center ${route==="jalur_merah"?"bg-danger-soft":"bg-success-soft"}`}><ShieldCheck className={`mx-auto size-10 ${route==="jalur_merah"?"text-danger":"text-success"}`}/><p className={`mt-3 font-display text-xl font-bold ${route==="jalur_merah"?"text-danger":"text-success"}`}>{route.replace("_"," ").toUpperCase()}</p><p className="mt-1 text-xs text-muted-foreground">Response ID CEI-260915-1044</p></div><div className="mt-6 space-y-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Received</span><strong>10:44 WIB</strong></div><div className="flex justify-between"><span className="text-muted-foreground">Channel</span><strong>Simulator API</strong></div><div className="flex justify-between"><span className="text-muted-foreground">Override</span><strong>No</strong></div></div></div></div>}

function Operations(){const metrics=[{label:"DO ready",value:"5",icon:FileCheck2},{label:"Trucks today",value:"8",icon:Truck},{label:"At terminal",value:"3",icon:Building2},{label:"Delivered",value:"12",icon:PackageCheck}];return <div className="space-y-6 animate-enter"><div className="grid gap-3 md:grid-cols-4">{metrics.map(({label,value,icon:Icon})=><div className="metric-card" key={label}><div className="metric-icon tone-info"><Icon/></div><div><p className="text-xs text-muted-foreground">{label}</p><p className="font-display text-2xl font-bold">{value}</p></div></div>)}</div><div className="panel overflow-hidden"><div className="border-b p-5"><h2 className="section-title">Today’s movement plan</h2><p className="section-subtitle">Gate, pickup, dan delivery schedule</p></div>{demoShipments.slice(2,6).map((s,i)=><div className="grid gap-3 border-b p-5 last:border-0 md:grid-cols-[1fr_1fr_1fr_auto] md:items-center" key={s.id}><div><p className="font-bold text-info">{s.shipment_no}</p><p className="text-xs text-muted-foreground">{s.container_no}</p></div><div><p className="text-sm font-semibold">{["B 9281 UEV","B 9120 TXR","B 7763 UIA","Pending assignment"][i]}</p><p className="text-xs text-muted-foreground">{i===3?"—":["Budi Santoso","Deni Saputra","Rahmat Hidayat","—"][i]}</p></div><div><p className="text-sm font-semibold">{["Gate in 13:30","Pickup 15:00","Delivery 16:45","Awaiting DO"][i]}</p><p className="text-xs text-muted-foreground">Tanjung Priok</p></div><span className={`status-pill ${i<2?"status-success":"status-warning"}`}>{i<2?"On schedule":"Attention"}</span></div>)}</div></div>}

function Exceptions(){return <div className="grid gap-6 lg:grid-cols-3 animate-enter">{[["Critical",1,"danger"],["High",2,"warning"],["Medium",2,"info"]].map(([label,count,tone])=><div className="panel p-5" key={label as string}><div className="flex items-center justify-between"><h2 className="section-title">{label}</h2><span className={`flex size-7 items-center justify-center rounded-md font-bold tone-${tone}`}>{count}</span></div><div className="mt-4 space-y-3">{Array.from({length:count as number}).map((_,i)=><div className="rounded-md border p-4" key={i}><p className="text-sm font-bold">{label==="Critical"?"Demurrage risk":label==="High"?"Inspection pending":"Document discrepancy"}</p><p className="mt-1 text-xs text-muted-foreground">IC-2609-08{19+i*23} · Due in {4+i*3}h</p><div className="mt-4 flex justify-between"><span className="text-xs font-semibold text-muted-foreground">Assigned: {i?"Rina":"Fajar"}</span><ChevronRight className="size-4"/></div></div>)}</div></div>)}</div>}

