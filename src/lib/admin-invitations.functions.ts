import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// No new administration UI: this is the authenticated invitation operation.
// Invitations never derive privileges or customer associations from metadata.
export const inviteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ email: z.string().email().max(254), fullName: z.string().trim().max(200) }))
  .handler(async ({ data, context }) => {
    const { data: roles, error } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    if (error || !roles?.some(r => r.role === "admin")) throw new Error("Hanya administrator dapat mengundang pengguna.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      data: { full_name: data.fullName },
      redirectTo: new URL("/dashboard", getRequest().url).href,
    });
    if (result.error) throw new Error("Undangan gagal dikirim. Periksa alamat email dan layanan pengiriman.");
    return { invited: true };
  });