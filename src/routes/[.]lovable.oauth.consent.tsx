import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, ShipWheel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/.lovable/oauth/consent")({
  // SSR has no localStorage session and would redirect signed-in users.
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Permintaan izin tidak lengkap: authorization_id wajib diisi.");
    const { data } = await supabase.auth.getSession();
    const next = `${location.pathname}${location.searchStr}`;
    if (!data.session) throw redirect({ to: "/auth", search: { next } });
  },
  loader: async ({ location }) => {
    const authorizationId = new URLSearchParams(location.search).get("authorization_id");
    if (!authorizationId) throw new Error("Permintaan izin tidak lengkap: authorization_id wajib diisi.");
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
    if (error) throw error;
    // Already-approved requests come back as a ready redirect: hand the caller straight back.
    if (!("authorization_id" in data)) throw redirect({ href: data.redirect_url });
    const { data: profile } = await supabase.auth.getUser();
    return { details: data, email: profile.user?.email ?? null };
  },
  component: Consent,
  errorComponent: ({ error }) => (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="panel w-full max-w-md p-6">
        <h1 className="font-display text-lg font-bold">Permintaan izin tidak dapat dimuat</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : String(error)}
        </p>
      </div>
    </main>
  ),
});

function Consent() {
  const { details, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientName = details.client.name ?? "aplikasi ini";

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const { data, error } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorization_id)
      : await supabase.auth.oauth.denyAuthorization(authorization_id);
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    window.location.href = data.redirect_url;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="panel w-full max-w-md p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="brand-mark"><ShipWheel /></div>
          <p className="font-display text-lg font-bold">CustomLink Enterprise</p>
        </div>
        <div className="mb-4 flex size-11 items-center justify-center rounded-md bg-primary/10 text-primary">
          <ShieldCheck className="size-6" />
        </div>
        <h1 className="font-display text-xl font-bold">Hubungkan {clientName} ke akun Anda</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Setelah disetujui, asisten tersebut dapat membaca data clearance atas nama akun ini — hanya data yang memang
          boleh Anda lihat.
        </p>
        {email && (
          <p className="mt-4 rounded-md border bg-muted/40 px-3 py-2 text-sm">
            Masuk sebagai <strong className="font-semibold">{email}</strong>
          </p>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        <div className="mt-6 flex flex-col gap-2">
          <Button disabled={busy} onClick={() => decide(true)}>Setujui dan hubungkan</Button>
          <Button disabled={busy} variant="outline" onClick={() => decide(false)}>Tolak</Button>
        </div>
        <p className="mt-5 text-xs text-muted-foreground">
          Jika Anda tidak meminta koneksi ini, pilih Tolak dan ganti kata sandi akun Anda.
        </p>
      </div>
    </main>
  );
}
