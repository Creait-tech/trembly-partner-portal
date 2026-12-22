import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { adminVendorsQuery, adminPackagesQuery, VENDOR_APPROVALS } from "@/lib/admin-queries";
import { formatCents } from "@/lib/calculations";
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

export function VendorsManager() {
  const { data: vendors } = useSuspenseQuery(adminVendorsQuery);
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<any | null>(null);

  async function save() {
    if (!editing) return;
    const { id, ...patch } = editing;
    const { error } = id
      ? await supabase.from("vendors").update(patch).eq("id", id)
      : await supabase.from("vendors").insert({ ...patch, active: true });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(id ? "Vendor updated" : "Vendor created");
    invalidate([["admin", "vendors"]]);
    setEditing(null);
  }

  async function setStatus(
    id: string,
    status: "pending" | "approved" | "needs_info" | "declined" | "expired",
  ) {
    const { error } = await supabase
      .from("vendors")
      .update({ approval_status: status })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Vendor ${status}`);
    invalidate([["admin", "vendors"]]);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-display text-xl">Vendor Directory</CardTitle>
          <CardDescription>
            Approved vendor directory. Approval status does not mean a vendor is booked for an
            event.
          </CardDescription>
        </div>
        <Button
          size="sm"
          onClick={() => setEditing({ display_name: "", approval_status: "pending" })}
        >
          <Plus className="mr-1 h-4 w-4" /> New vendor
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Display name">
                <Input
                  value={editing.display_name ?? ""}
                  onChange={(e) => setEditing({ ...editing, display_name: e.target.value })}
                />
              </Field>
              <Field label="Business name">
                <Input
                  value={editing.business_name ?? ""}
                  onChange={(e) => setEditing({ ...editing, business_name: e.target.value })}
                />
              </Field>
              <Field label="Contact email">
                <Input
                  value={editing.contact_email ?? ""}
                  onChange={(e) => setEditing({ ...editing, contact_email: e.target.value })}
                />
              </Field>
              <Field label="Contact phone">
                <Input
                  value={editing.contact_phone ?? ""}
                  onChange={(e) => setEditing({ ...editing, contact_phone: e.target.value })}
                />
              </Field>
              <Field label="Service area">
                <Input
                  value={editing.service_area ?? ""}
                  onChange={(e) => setEditing({ ...editing, service_area: e.target.value })}
                />
              </Field>
              <Field label="Approval status">
                <Select
                  value={editing.approval_status ?? "pending"}
                  onValueChange={(v) => setEditing({ ...editing, approval_status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VENDOR_APPROVALS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
        {vendors?.map((v) => (
          <div
            key={v.id}
            className="flex items-center justify-between rounded-lg border border-border p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{v.display_name}</span>
                {!v.active && (
                  <Badge variant="outline" className="border-burnt/40 text-burnt">
                    Inactive
                  </Badge>
                )}
              </div>
              <div className="flex gap-3 text-xs text-muted-foreground">
                {v.business_name && <span>{v.business_name}</span>}
                {v.contact_email && <span>{v.contact_email}</span>}
                {v.service_area && <span>{v.service_area}</span>}
              </div>
            </div>
            <Select
              value={v.approval_status}
              onValueChange={(s) =>
                setStatus(v.id, s as "pending" | "approved" | "needs_info" | "declined" | "expired")
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VENDOR_APPROVALS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="ghost" onClick={() => setEditing(v as any)}>
              Edit
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function PackagesManager() {
  const { data: packages } = useSuspenseQuery(adminPackagesQuery);
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<any | null>(null);

  async function save() {
    if (!editing) return;
    const { id, ...patch } = editing;
    const clean = {
      ...patch,
      base_price_cents: patch.base_price_cents || 0,
      minimum_duration_nights: patch.minimum_duration_nights || 2,
      is_ticketed: !!patch.is_ticketed,
      avatar_required: !!patch.avatar_required,
    };
    const { error } = id
      ? await supabase.from("packages").update(clean).eq("id", id)
      : await supabase
          .from("packages")
          .insert({ ...clean, active: true, sort_order: 99, code: `pkg-${Date.now()}` });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(id ? "Package updated" : "Package created");
    invalidate([["admin", "packages"], ["packages"]]);
    setEditing(null);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-display text-xl">Package Management</CardTitle>
          <CardDescription>
            Configure retreat packages. The builder and journey adapt to the selected package.
          </CardDescription>
        </div>
        <Button
          size="sm"
          onClick={() =>
            setEditing({
              name: "",
              base_price_cents: 0,
              minimum_duration_nights: 2,
              is_ticketed: false,
              avatar_required: false,
            })
          }
        >
          <Plus className="mr-1 h-4 w-4" /> New package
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
              <Field label="Base price ($)">
                <Input
                  type="number"
                  value={(editing.base_price_cents ?? 0) / 100}
                  onChange={(e) =>
                    setEditing({ ...editing, base_price_cents: Number(e.target.value) * 100 })
                  }
                />
              </Field>
              <Field label="Min duration (nights)">
                <Input
                  type="number"
                  value={editing.minimum_duration_nights ?? 2}
                  onChange={(e) =>
                    setEditing({ ...editing, minimum_duration_nights: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Ticketed retreat?">
                <Switch
                  checked={!!editing.is_ticketed}
                  onCheckedChange={(v) => setEditing({ ...editing, is_ticketed: v })}
                />
              </Field>
              <Field label="Avatar required?">
                <Switch
                  checked={!!editing.avatar_required}
                  onCheckedChange={(v) => setEditing({ ...editing, avatar_required: v })}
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
        {packages?.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-lg border border-border p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{p.name}</span>
                {p.is_ticketed && (
                  <Badge variant="secondary" className="text-xs">
                    Ticketed
                  </Badge>
                )}
                {p.avatar_required && (
                  <Badge variant="secondary" className="text-xs">
                    Avatar
                  </Badge>
                )}
                {!p.active && (
                  <Badge variant="outline" className="border-burnt/40 text-burnt">
                    Inactive
                  </Badge>
                )}
              </div>
              {p.description && (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-1">{p.description}</p>
              )}
              <span className="text-xs text-muted-foreground">
                Base {formatCents(Number(p.base_price_cents))} · Min {p.minimum_duration_nights}{" "}
                nights
              </span>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setEditing(p as any)}>
              Edit
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
