import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, Mail, ShipWheel } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/auth")({
  // The consent page sends unauthenticated users here with the request to return to.
  validateSearch: (s: Record<string, unknown>) => ({ next: typeof s["next"] === "string" ? s["next"] : "" }),
  head: () => ({ meta: [
    { title: "Masuk — CustomLink Enterprise" },
    { name: "description", content: "Masuk ke workspace customs clearance dan logistics management CustomLink Enterprise." },
    { property: "og:title", content: "Masuk — CustomLink Enterprise" },
    { property: "og:description", content: "Akses workflow customs clearance impor end-to-end." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true);
    if (mode === "signup") { setLoading(false); toast.error("Pendaftaran hanya melalui undangan administrator."); return; }
    const result = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
    setLoading(false);
    if (result.error) { toast.error(result.error.message); return; }
    if (next) window.location.assign(oauthReturnPath(next));
    else navigate({ to: "/dashboard" });
  }

  async function googleSignIn() {
    // Keep the pending agent authorization: return to the consent page, not to "/".
    const target = next ? new URL(oauthReturnPath(next), window.location.origin).href : window.location.origin;
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: target });
    if (result.error) toast.error(result.error.message);
    if (!result.redirected && !result.error) {
      if (next) window.location.assign(oauthReturnPath(next));
      else navigate({ to: "/dashboard" });
    }
  }

  return <main className="auth-shell min-h-screen">
    <section className="auth-story hidden lg:flex">
      <div className="relative z-10 max-w-xl">
        <div className="mb-14 flex items-center gap-3"><div className="brand-mark"><ShipWheel /></div><p className="font-display text-xl font-bold">CustomLink Enterprise</p></div>
        <p className="mb-4 text-sm font-semibold uppercase text-success">Customs intelligence platform</p>
        <h1 className="font-display text-5xl font-bold leading-tight">Kendalikan setiap tahap impor, dari dokumen hingga delivery.</h1>
        <p className="mt-6 max-w-lg text-base leading-7 text-sidebar-foreground/70">Satu sumber data untuk tim customer service, PIB, customs, dan operasi—dengan visibilitas real-time untuk semua pihak.</p>
        <div className="mt-10 grid grid-cols-3 gap-5">
          {["Workflow terintegrasi", "SLA terpantau", "Audit siap pakai"].map((item) => <div key={item} className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 text-success"/><span>{item}</span></div>)}
        </div>
      </div>
      <div className="auth-grid" aria-hidden="true" />
    </section>
    <section className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-9 lg:hidden"><div className="flex items-center gap-3"><div className="brand-mark"><ShipWheel /></div><p className="font-display text-xl font-bold">CustomLink Enterprise</p></div></div>
        <p className="text-sm font-semibold text-info">PORTAL OPERASIONAL</p>
        <h2 className="mt-2 font-display text-3xl font-bold">{mode === "signin" ? "Selamat datang kembali" : "Buat akun perusahaan"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{mode === "signin" ? "Masuk untuk melanjutkan pekerjaan clearance Anda." : "Mulai kelola proses impor dalam satu workspace."}</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          {mode === "signup" && <div className="space-y-2"><Label htmlFor="name">Nama lengkap</Label><Input id="name" required value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} placeholder="Nama Anda" /></div>}
          <div className="space-y-2"><Label htmlFor="email">Email perusahaan</Label><div className="relative"><Mail className="input-icon"/><Input id="email" type="email" required value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} className="pl-10" placeholder="nama@perusahaan.co.id" /></div></div>
          <div className="space-y-2"><div className="flex justify-between"><Label htmlFor="password">Kata sandi</Label></div><div className="relative"><LockKeyhole className="input-icon"/><Input id="password" type={showPassword?"text":"password"} required minLength={8} value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})} className="px-10" placeholder="Minimal 8 karakter"/><Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" onClick={()=>setShowPassword(!showPassword)} aria-label="Tampilkan kata sandi">{showPassword?<EyeOff/>:<Eye/>}</Button></div></div>
          <Button className="h-11 w-full" disabled={loading}>{loading?<Loader2 className="animate-spin"/>:<>{mode === "signin"?"Masuk":"Daftar"}<ArrowRight/></>}</Button>
        </form>
        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border"/>ATAU<span className="h-px flex-1 bg-border"/></div>
        <Button variant="outline" className="h-11 w-full" onClick={googleSignIn}><span className="google-dot">G</span>Lanjutkan dengan Google</Button>
        <div className="mt-7 flex items-center justify-center gap-1 text-sm text-muted-foreground"><span>{mode === "signin"?"Belum punya akun?":"Sudah punya akun?"}</span><Button type="button" variant="link" className="h-auto p-0 text-info" onClick={()=>setMode(mode === "signin"?"signup":"signin")}>{mode === "signin"?"Daftar sekarang":"Masuk"}</Button></div>
      </div>
    </section>
  </main>;
}
