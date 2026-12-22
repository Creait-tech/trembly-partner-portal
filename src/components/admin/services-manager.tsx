import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  adminServicesQuery,
  adminCategoriesQuery,
  PRICING_METHODS,
  PRICE_DISPLAYS,
} from "@/lib/admin-queries";
import { formatCents } from "@/lib/calculations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Save } from "lucide-react";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export function useInvalidate() {
  const qc = useQueryClient();
  return (keys: string[][]) => keys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
}

export function ServicesManager() {
  const { data: services } = useSuspenseQuery(adminServicesQuery);
  const { data: categories } = useSuspenseQuery(adminCategoriesQuery);
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<any | null>(null);

  async function save() {
    if (!editing) return;
    const { id, ...patch } = editing;
    const clean = {
      ...patch,
      estimated_price_cents: patch.estimated_price_cents || null,
      estimated_price_min_cents: patch.estimated_price_min_cents || null,
      estimated_price_max_cents: patch.estimated_price_max_cents || null,
      min_charge_cents: patch.min_charge_cents || null,
      max_participants: patch.max_participants || null,
      session_duration_minutes: patch.session_duration_minutes || null,
    };
    const { error } = id
      ? await supabase.from("services").update(clean).eq("id", id)
      : await supabase.from("services").insert({ ...clean, active: true, sort_order: 99 });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(id ? "Service updated" : "Service created");
    invalidate([["admin", "services"], ["services"]]);
    setEditing(null);
  }

  async function toggle(id: string, active: boolean) {
    const { error } = await supabase.from("services").update({ active }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(active ? "Service activated" : "Service deactivated");
    invalidate([["admin", "services"], ["services"]]);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-display text-xl">Service & Experience Catalog</CardTitle>
          <CardDescription>
            Add, price, activate or deactivate services. Inactive services stay in history but won't
            appear for new retreats.
          </CardDescription>
        </div>
        <Button
          size="sm"
          onClick={() =>
            setEditing({
              name: "",
              category_id: "",
              pricing_method: "flat",
              price_display: "fixed",
            })
          }
        >
          <Plus className="mr-1 h-4 w-4" /> New service
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Name">
                <Input
                  value={editing.name ?? ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </Field>
              <Field label="Category">
                <Select
                  value={editing.category_id ?? ""}
                  onValueChange={(v) => setEditing({ ...editing, category_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Pricing method">
                <Select
                  value={editing.pricing_method ?? "flat"}
                  onValueChange={(v) => setEditing({ ...editing, pricing_method: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRICING_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Price display">
                <Select
                  value={editing.price_display ?? "fixed"}
                  onValueChange={(v) => setEditing({ ...editing, price_display: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRICE_DISPLAYS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Estimated price ($)">
                <Input
                  type="number"
                  value={editing.estimated_price_cents ? editing.estimated_price_cents / 100 : ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      estimated_price_cents: e.target.value ? Number(e.target.value) * 100 : null,
                    })
                  }
                />
              </Field>
              <Field label="Min charge ($)">
                <Input
                  type="number"
                  value={editing.min_charge_cents ? editing.min_charge_cents / 100 : ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      min_charge_cents: e.target.value ? Number(e.target.value) * 100 : null,
                    })
                  }
                />
              </Field>
              <Field label="Range min ($)">
                <Input
                  type="number"
                  value={
                    editing.estimated_price_min_cents ? editing.estimated_price_min_cents / 100 : ""
                  }
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      estimated_price_min_cents: e.target.value
                        ? Number(e.target.value) * 100
                        : null,
                    })
                  }
                />
              </Field>
              <Field label="Range max ($)">
                <Input
                  type="number"
                  value={
                    editing.estimated_price_max_cents ? editing.estimated_price_max_cents / 100 : ""
                  }
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      estimated_price_max_cents: e.target.value
                        ? Number(e.target.value) * 100
                        : null,
                    })
                  }
                />
              </Field>
              <Field label="Max participants">
                <Input
                  type="number"
                  value={editing.max_participants ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, max_participants: Number(e.target.value) || null })
                  }
                />
              </Field>
              <Field label="Duration (min)">
                <Input
                  type="number"
                  value={editing.session_duration_minutes ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      session_duration_minutes: Number(e.target.value) || null,
                    })
                  }
                />
              </Field>
            </div>
            <Field label="Public description">
              <Textarea
                rows={2}
                value={editing.public_description ?? ""}
                onChange={(e) => setEditing({ ...editing, public_description: e.target.value })}
              />
            </Field>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={save}>
                <Save className="mr-1 h-4 w-4" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        <Separator />
        {services?.map((s) => (
          <div
            key={s.id}
            className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{s.name}</span>
                <Badge variant="outline" className="text-xs">
                  {s.category?.name ?? "Uncategorized"}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {(s.pricing_method as string).replace(/_/g, " ")}
                </Badge>
                {!s.active && (
                  <Badge variant="outline" className="border-burnt/40 text-burnt">
                    Inactive
                  </Badge>
                )}
              </div>
              {s.public_description && (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                  {s.public_description}
                </p>
              )}
              <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                {s.estimated_price_cents != null && (
                  <span>Est. {formatCents(Number(s.estimated_price_cents))}</span>
                )}
                {s.estimated_price_min_cents != null && s.estimated_price_max_cents != null && (
                  <span>
                    Range {formatCents(Number(s.estimated_price_min_cents))}–
                    {formatCents(Number(s.estimated_price_max_cents))}
                  </span>
                )}
                {s.min_charge_cents != null && (
                  <span>Min {formatCents(Number(s.min_charge_cents))}</span>
                )}
                {s.session_duration_minutes != null && (
                  <span>{s.session_duration_minutes} min</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={s.active} onCheckedChange={(v) => toggle(s.id, v)} />
              <Button size="sm" variant="ghost" onClick={() => setEditing(s as any)}>
                Edit
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
