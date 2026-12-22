import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { adminCateringQuery } from "@/lib/admin-queries";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Save } from "lucide-react";
import { Field, useInvalidate } from "./services-manager";

export function CateringManager() {
  const { data: catering } = useSuspenseQuery(adminCateringQuery);
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<any | null>(null);
  const [rateDraft, setRateDraft] = useState<Record<string, string>>({});

  async function savePackage() {
    if (!editing) return;
    const { id, ...patch } = editing;
    const { error } = id
      ? await supabase.from("catering_packages").update(patch).eq("id", id)
      : await supabase
          .from("catering_packages")
          .insert({ ...patch, active: true, sort_order: 99, code: `pkg-${Date.now()}` });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(id ? "Catering package updated" : "Catering package created");
    invalidate([["admin", "catering"], ["catering-packages"]]);
    setEditing(null);
  }

  async function saveRate(rateId: string, mealType: string) {
    const val = rateDraft[rateId];
    if (val == null) return;
    const { error } = await supabase
      .from("meal_rates")
      .update({ rate_cents: Number(val) * 100 })
      .eq("id", rateId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${mealType} rate updated`);
    invalidate([["admin", "catering"], ["catering-packages"]]);
    setRateDraft((d) => ({ ...d, [rateId]: "" }));
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-display text-xl">Catering Database</CardTitle>
          <CardDescription>
            Manage dining packages and per-meal rates. The calculation engine pulls these rates —
            changing them updates every eligible new estimate.
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setEditing({ name: "", description: "" })}>
          <Plus className="mr-1 h-4 w-4" /> New package
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {editing && (
          <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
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
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={savePackage}>
                <Save className="mr-1 h-4 w-4" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {catering?.map((cp) => (
          <div key={cp.id} className="rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-display font-semibold">{cp.name}</span>
                {!cp.active && (
                  <Badge variant="outline" className="ml-2 border-burnt/40 text-burnt">
                    Inactive
                  </Badge>
                )}
              </div>
              <Button size="sm" variant="ghost" onClick={() => setEditing(cp as any)}>
                Edit
              </Button>
            </div>
            {cp.description && (
              <p className="mt-1 text-sm text-muted-foreground">{cp.description}</p>
            )}
            <div className="mt-3 space-y-2">
              {cp.meal_rates?.map((r: any) => (
                <div key={r.id} className="flex items-center gap-2 text-sm">
                  <span className="w-32 capitalize">{r.meal_type.replace(/_/g, " ")}</span>
                  <Input
                    type="number"
                    className="w-28"
                    defaultValue={Number(r.rate_cents) / 100}
                    onChange={(e) => setRateDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                  />
                  <span className="text-muted-foreground">per cover</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => saveRate(r.id, r.meal_type)}
                    disabled={!rateDraft[r.id]}
                  >
                    Update
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
