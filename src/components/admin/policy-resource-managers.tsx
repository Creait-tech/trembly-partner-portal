import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { adminPoliciesQuery, adminResourcesQuery, POLICY_STATUSES } from "@/lib/admin-queries";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Save } from "lucide-react";
import { Field, useInvalidate } from "./services-manager";

export function PoliciesManager() {
  const { data: policies } = useSuspenseQuery(adminPoliciesQuery);
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<any | null>(null);

  async function save() {
    if (!editing) return;
    const { id, ...patch } = editing;
    const { error } = id
      ? await supabase.from("policies").update(patch).eq("id", id)
      : await supabase.from("policies").insert({ ...patch, status: "draft" });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(id ? "Policy updated" : "Policy created");
    invalidate([["admin", "policies"], ["policies"]]);
    setEditing(null);
  }

  async function setStatus(id: string, status: "draft" | "approved") {
    const { error } = await supabase.from("policies").update({ status }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Policy ${status}`);
    invalidate([["admin", "policies"], ["policies"]]);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-display text-xl">Policies & Business Rules</CardTitle>
          <CardDescription>
            Draft policies are not approved contractual terms. Do not use draft policies as approved
            requirements.
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setEditing({ area: "", name: "", terms: "" })}>
          <Plus className="mr-1 h-4 w-4" /> New policy
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Area">
                <Input
                  value={editing.area ?? ""}
                  onChange={(e) => setEditing({ ...editing, area: e.target.value })}
                />
              </Field>
              <Field label="Name">
                <Input
                  value={editing.name ?? ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Terms">
              <Textarea
                rows={3}
                value={editing.terms ?? ""}
                onChange={(e) => setEditing({ ...editing, terms: e.target.value })}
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
        {policies?.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-lg border border-border p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {p.area}
                </Badge>
                <span className="font-medium">{p.name}</span>
                {p.status === "draft" && (
                  <Badge variant="outline" className="border-burnt/40 text-burnt">
                    Draft
                  </Badge>
                )}
                {p.status === "approved" && (
                  <Badge variant="outline" className="border-moss/40 text-moss">
                    Approved
                  </Badge>
                )}
              </div>
              {p.terms && (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{p.terms}</p>
              )}
            </div>
            <Select
              value={p.status}
              onValueChange={(s) => setStatus(p.id, s as "draft" | "approved")}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {POLICY_STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="ghost" onClick={() => setEditing(p as any)}>
              Edit
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ResourcesManager() {
  const { data: resources } = useSuspenseQuery(adminResourcesQuery);
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<any | null>(null);

  async function save() {
    if (!editing) return;
    const { id, ...patch } = editing;
    const { error } = id
      ? await supabase.from("resources").update(patch).eq("id", id)
      : await supabase.from("resources").insert({ ...patch, published: false, sort_order: 99 });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(id ? "Resource updated" : "Resource created");
    invalidate([["admin", "resources"]]);
    setEditing(null);
  }

  async function togglePublish(id: string, published: boolean) {
    const { error } = await supabase.from("resources").update({ published }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(published ? "Published to hosts" : "Unpublished");
    invalidate([["admin", "resources"]]);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-display text-xl">Resource Library</CardTitle>
          <CardDescription>
            Training videos, guides, templates and tutorials. Only published resources show to
            hosts.
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setEditing({ title: "", type: "guide", url: "" })}>
          <Plus className="mr-1 h-4 w-4" /> New resource
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Title">
                <Input
                  value={editing.title ?? ""}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                />
              </Field>
              <Field label="Type">
                <Input
                  value={editing.type ?? ""}
                  onChange={(e) => setEditing({ ...editing, type: e.target.value })}
                  placeholder="guide, video, template..."
                />
              </Field>
              <Field label="URL">
                <Input
                  value={editing.url ?? ""}
                  onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Description">
              <Textarea
                rows={2}
                value={editing.description ?? ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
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
        {resources?.map((r) => (
          <div
            key={r.id}
            className="flex items-center justify-between rounded-lg border border-border p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  {r.type}
                </Badge>
                <span className="font-medium">{r.title}</span>
              </div>
              {r.description && (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-1">{r.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {r.published ? "Published" : "Draft"}
              </span>
              <Switch checked={r.published} onCheckedChange={(v) => togglePublish(r.id, v)} />
              <Button size="sm" variant="ghost" onClick={() => setEditing(r as any)}>
                Edit
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
