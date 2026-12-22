import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { db, must, errorMessage, type Profile } from "@/lib/db";
import { ROLE_LABELS, useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My Account — Trembly Bald" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user, roles } = useAuth();
  const qc = useQueryClient();
  const key = ["my-profile", user?.id];
  const { data: profile } = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () =>
      (await must<Profile[]>(db.from("portal_profiles").select("*").eq("user_id", user!.id)))[0] ?? null,
  });
  const [form, setForm] = useState({ full_name: "", phone: "", business_name: "" });
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({
      full_name: profile?.full_name ?? (user?.user_metadata?.["full_name"] as string | undefined) ?? "",
      phone: profile?.phone ?? "",
      business_name: profile?.business_name ?? "",
    });
  }, [profile, user]);

  async function saveProfile() {
    if (!user) return;
    setBusy(true);
    try {
      await must(
        db.from("portal_profiles")
          .upsert({ user_id: user.id, email: user.email, full_name: form.full_name.trim() || null, phone: form.phone.trim() || null, business_name: form.business_name.trim() || null })
          .select("user_id"),
      );
      await supabase.auth.updateUser({ data: { full_name: form.full_name.trim() } });
      void qc.invalidateQueries({ queryKey: key });
      toast.success("Saved.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function savePassword() {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      setPassword("");
      toast.success("Password updated.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-3xl text-foreground">My Account</h1>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Your details</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2">
            {user?.email}
            {roles.map((r) => <Badge key={r} variant="secondary">{ROLE_LABELS[r]}</Badge>)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="a-name">Full name</Label>
            <Input id="a-name" autoComplete="name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="a-phone">Mobile phone</Label>
              <Input id="a-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="a-biz">Business or brand name</Label>
              <Input id="a-biz" autoComplete="organization" value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Your phone and email are shared with a partner only after one of you accepts the other's request.
          </p>
          <Button onClick={() => void saveProfile()} disabled={busy}>Save</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Change password</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="a-pass">New password</Label>
            <Input id="a-pass" type="password" minLength={8} autoComplete="new-password" value={password} placeholder="At least 8 characters" onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button variant="outline" onClick={() => void savePassword()} disabled={busy || password.length < 8}>Update</Button>
        </CardContent>
      </Card>
    </div>
  );
}
