// Links and contact details shown around the portal. Changed here, no code needed.
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { db, errorMessage } from "@/lib/db";
import { usePortalSettings } from "@/routes/resources";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELDS = [
  { key: "support_email", label: "Support email shown to partners", link: false },
  { key: "support_phone", label: "Support phone shown to partners", link: false },
  { key: "affiliate_signup_url", label: "Referral program sign-up link (CreaitOS Affiliate Manager)", link: true },
  { key: "affiliate_dashboard_url", label: "Referral partner dashboard link", link: true },
] as const;

export function SettingsManager() {
  const qc = useQueryClient();
  const { data: settings } = usePortalSettings();
  const [form, setForm] = useState<Record<string, string>>({});
  useEffect(() => {
    if (settings) setForm({ ...settings });
  }, [settings]);

  const bad = FIELDS.filter((f) => f.link && (form[f.key] ?? "").trim() && !(form[f.key] ?? "").trim().startsWith("https://"));
  const save = useMutation({
    mutationFn: async () => {
      const rows = FIELDS.map((f) => ({ key: f.key, value: (form[f.key] ?? "").trim() || null, updated_at: new Date().toISOString() }));
      const { error } = await db.from("portal_settings").upsert(rows);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Saved.");
      void qc.invalidateQueries({ queryKey: ["portal-settings"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">Portal settings</CardTitle>
        <CardDescription>Contact details and links partners see. Links must start with https://</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-2">
            <Label htmlFor={`set-${f.key}`}>{f.label}</Label>
            <Input id={`set-${f.key}`} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
          </div>
        ))}
        {bad.length > 0 && <p className="text-xs text-destructive">Links must start with https://</p>}
        <Button onClick={() => save.mutate()} disabled={save.isPending || bad.length > 0}>Save</Button>
      </CardContent>
    </Card>
  );
}
