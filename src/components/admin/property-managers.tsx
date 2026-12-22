import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { adminAccommodationQuery, adminEquipmentQuery } from "@/lib/admin-queries";
import { formatCents } from "@/lib/calculations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Save } from "lucide-react";
import { Field, useInvalidate } from "./services-manager";

export function AccommodationManager() {
  const { data: accom } = useSuspenseQuery(adminAccommodationQuery);
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<any | null>(null);

  async function save() {
    if (!editing) return;
    const { id, ...patch } = editing;
    const clean = {
      ...patch,
      suggested_price_cents: patch.suggested_price_cents || 0,
      standard_positions: patch.standard_positions || 0,
    };
    const { error } = id
      ? await supabase.from("accommodation_categories").update(clean).eq("id", id)
      : await supabase.from("accommodation_categories").insert({
          ...clean,
          active: true,
          sort_order: 99,
          code: `AC-${Date.now().toString().slice(-3)}`,
        });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(id ? "Accommodation updated" : "Accommodation created");
    invalidate([["admin", "accommodation"], ["accommodation-categories"]]);
    setEditing(null);
  }

  async function toggle(id: string, active: boolean) {
    const { error } = await supabase
      .from("accommodation_categories")
      .update({ active })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    invalidate([["admin", "accommodation"], ["accommodation-categories"]]);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-display text-xl">Property & Accommodation</CardTitle>
          <CardDescription>
            Manage accommodation categories, occupancy positions and suggested prices.
          </CardDescription>
        </div>
        <Button
          size="sm"
          onClick={() =>
            setEditing({
              name: "",
              description: "",
              standard_positions: 1,
              suggested_price_cents: 0,
            })
          }
        >
          <Plus className="mr-1 h-4 w-4" /> New category
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Name">
                <Input
                  value={editing.name ?? ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </Field>
              <Field label="Description">
                <Input
                  value={editing.description ?? ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </Field>
              <Field label="Standard positions">
                <Input
                  type="number"
                  value={editing.standard_positions ?? 0}
                  onChange={(e) =>
                    setEditing({ ...editing, standard_positions: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Suggested price ($)">
                <Input
                  type="number"
                  value={(editing.suggested_price_cents ?? 0) / 100}
                  onChange={(e) =>
                    setEditing({ ...editing, suggested_price_cents: Number(e.target.value) * 100 })
                  }
                />
              </Field>
            </div>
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
        {accom?.map((a) => (
          <div
            key={a.id}
            className="flex items-center justify-between rounded-lg border border-border p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{a.name}</span>
                <Badge variant="secondary" className="text-xs">
                  {a.standard_positions} positions
                </Badge>
                {!a.active && (
                  <Badge variant="outline" className="border-burnt/40 text-burnt">
                    Inactive
                  </Badge>
                )}
              </div>
              {a.description && (
                <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
              )}
              <span className="text-xs text-muted-foreground">
                Suggested {formatCents(Number(a.suggested_price_cents))}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={a.active} onCheckedChange={(v) => toggle(a.id, v)} />
              <Button size="sm" variant="ghost" onClick={() => setEditing(a as any)}>
                Edit
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function EquipmentManager() {
  const { data: equipment } = useSuspenseQuery(adminEquipmentQuery);
  const invalidate = useInvalidate();
  const [draft, setDraft] = useState<Record<string, string>>({});

  async function saveQty(id: string) {
    const val = draft[id];
    if (val == null) return;
    const { error } = await supabase
      .from("equipment_inventory")
      .update({ quantity_owned: Number(val), quantity_available: Number(val) })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Quantity updated");
    invalidate([["admin", "equipment"]]);
    setDraft((d) => ({ ...d, [id]: "" }));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">Equipment & Amenities</CardTitle>
        <CardDescription>
          Track owned inventory, availability and condition. Service selections trigger equipment
          requirements from this catalog.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {equipment?.map((e) => (
          <div key={e.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
            <div className="flex-1">
              <span className="font-medium">{e.name}</span>
              <div className="flex gap-3 text-xs text-muted-foreground">
                <span>{e.category}</span>
                <span>Condition: {e.condition}</span>
                {e.storage_location && <span>Location: {e.storage_location}</span>}
              </div>
            </div>
            <Badge variant="secondary">{e.quantity_owned} owned</Badge>
            <Input
              type="number"
              className="w-24"
              placeholder={String(e.quantity_owned)}
              onChange={(ev) => setDraft((d) => ({ ...d, [e.id]: ev.target.value }))}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={!draft[e.id]}
              onClick={() => saveQty(e.id)}
            >
              Update qty
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
