import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { inviteUser } from "@/lib/admin-invitations.functions";

// Visibility is a convenience only; inviteUser re-checks the admin role on the server.
function useIsAdmin() {
  return useQuery({
    queryKey: ["my-admin-role"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return false;
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", auth.user.id);
      return (data ?? []).some(r => r.role === "admin");
    },
  });
}

export function InviteUserDialog() {
  const { data: isAdmin } = useIsAdmin();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const invite = useServerFn(inviteUser);
  const mutation = useMutation({
    mutationFn: invite,
    onSuccess: () => { toast.success(`Undangan terkirim ke ${email}`); setEmail(""); setFullName(""); setOpen(false); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Undangan gagal dikirim."),
  });
  if (!isAdmin) return null;
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button variant="outline" size="sm"><UserPlus/> Undang Pengguna</Button></DialogTrigger>
    <DialogContent>
      <DialogHeader><DialogTitle>Undang Pengguna</DialogTitle><DialogDescription>Pengguna akan menerima email undangan untuk membuat akun.</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); mutation.mutate({ data: { email: email.trim(), fullName } }); }}>
        <label className="field-label">Email<Input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@contoh.com"/></label>
        <label className="field-label">Nama lengkap<Input value={fullName} onChange={e => setFullName(e.target.value)} maxLength={200}/></label>
        <DialogFooter><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Mengirim..." : "Kirim undangan"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
