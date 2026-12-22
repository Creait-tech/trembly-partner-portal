import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Download, Pencil, Plus, Trash2 } from "lucide-react";
import { db, must, errorMessage, type Cabin, type Guest, type RetreatEvent } from "@/lib/db";
import { accommodationCategoriesQuery } from "@/lib/queries";
import {
  NoEventYet,
  RetreatPageHeader,
  useCurrentEvent,
} from "@/components/event-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/guests")({
  head: () => ({
    meta: [
      { title: "Guests & Rooming — Trembly Bald" },
      {
        name: "description",
        content: "Your guest list, registration link, room assignments and dietary needs.",
      },
    ],
  }),
  component: GuestsPage,
});

const NONE = "none";

const STATUS_LABEL: Record<Guest["status"], string> = {
  registered: "Registered",
  confirmed: "Confirmed",
  waitlist: "Waitlist",
  cancelled: "Cancelled",
};
const PAYMENT_LABEL: Record<Guest["payment_status"], string> = {
  unpaid: "Not paid",
  deposit: "Deposit paid",
  paid: "Paid in full",
  comped: "Comped",
  refunded: "Refunded",
};
const TYPE_LABEL: Record<Guest["guest_type"], string> = {
  guest: "Guest",
  host: "Host",
  facilitator: "Facilitator",
  staff: "Staff",
};

type GuestDraft = Partial<Guest> & { full_name: string };

const EMPTY_DRAFT: GuestDraft = { full_name: "", guest_type: "guest", status: "confirmed" };

function GuestsPage() {
  const { event, events, isLoading, select } = useCurrentEvent();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<GuestDraft | null>(null);

  const guestsKey = ["guests", event?.id];
  const { data: guests = [] } = useQuery({
    queryKey: guestsKey,
    enabled: !!event,
    queryFn: () =>
      must<Guest[]>(
        db.from("guests").select("*").eq("event_id", event!.id).order("created_at"),
      ),
  });
  const { data: cabins = [] } = useQuery({
    queryKey: ["cabins"],
    queryFn: () =>
      must<Cabin[]>(db.from("portal_cabins").select("*").eq("active", true).order("sort_order")),
    staleTime: 5 * 60_000,
  });
  const { data: roomTypes = [] } = useQuery(accommodationCategoriesQuery);

  const refresh = () => qc.invalidateQueries({ queryKey: guestsKey });

  const save = useMutation({
    mutationFn: async (draft: GuestDraft) => {
      const { id, created_at: _c, event_id: _e, ...fields } = draft as Guest;
      const row = { ...fields, full_name: draft.full_name.trim() };
      if (id) await must(db.from("guests").update(row).eq("id", id).select("id"));
      else
        await must(
          db
            .from("guests")
            .insert({ ...row, event_id: event!.id, source: "host" })
            .select("id"),
        );
    },
    onSuccess: () => {
      setEditing(null);
      void refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const patch = useMutation({
    mutationFn: async ({ id, fields }: { id: string; fields: Partial<Guest> }) => {
      await must(db.from("guests").update(fields).eq("id", id).select("id"));
    },
    onMutate: async ({ id, fields }) => {
      await qc.cancelQueries({ queryKey: guestsKey });
      const previous = qc.getQueryData<Guest[]>(guestsKey);
      qc.setQueryData<Guest[]>(guestsKey, (old) =>
        (old ?? []).map((g) => (g.id === id ? { ...g, ...fields } : g)),
      );
      return { previous };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(guestsKey, ctx.previous);
      toast.error(errorMessage(e));
    },
    onSettled: () => void refresh(),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await must(db.from("guests").delete().eq("id", id).select("id"));
    },
    onSuccess: () => void refresh(),
    onError: (e) => toast.error(errorMessage(e)),
  });

  const active = guests.filter((g) => g.status !== "cancelled");
  const attending = active.filter((g) => g.status !== "waitlist");
  const stats = {
    guests: attending.filter((g) => g.guest_type === "guest").length,
    team: attending.filter((g) => g.guest_type !== "guest").length,
    roomed: attending.filter((g) => g.cabin_id).length,
    waivers: attending.filter((g) => g.waiver_signed).length,
    waitlist: active.filter((g) => g.status === "waitlist").length,
    dietary: attending.filter((g) => g.dietary || g.allergies).length,
  };

  const occupancy = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of attending) if (g.cabin_id) counts.set(g.cabin_id, (counts.get(g.cabin_id) ?? 0) + 1);
    return counts;
  }, [attending]);

  function exportCsv() {
    const cabinName = (id: string | null) => cabins.find((c) => c.id === id)?.name ?? "";
    const typeName = (id: string | null) => roomTypes.find((c) => c.id === id)?.name ?? "";
    const header = [
      "Name", "Email", "Phone", "Type", "Status", "Cabin", "Room", "Room type wanted",
      "Roommate request", "Dietary", "Allergies", "Accessibility", "Emergency contact",
      "Emergency phone", "Arrival notes", "Waiver", "Payment", "Notes",
    ];
    const rows = guests.map((g) => [
      g.full_name, g.email, g.phone, TYPE_LABEL[g.guest_type], STATUS_LABEL[g.status],
      cabinName(g.cabin_id), g.room_label, typeName(g.accommodation_category_id),
      g.roommate_request, g.dietary, g.allergies, g.accessibility, g.emergency_contact_name,
      g.emergency_contact_phone, g.arrival_notes, g.waiver_signed ? "Signed" : "Pending",
      PAYMENT_LABEL[g.payment_status], g.notes,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event?.name ?? "retreat"} guest list.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) return null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <RetreatPageHeader
        title="Guests & Rooming"
        intro="Everyone coming to your retreat, where they are sleeping and what they need. Share the registration link and guests add themselves."
        events={events}
        event={event}
        onSelect={select}
        actions={
          event && (
            <>
              <Button variant="outline" onClick={exportCsv} disabled={guests.length === 0}>
                <Download className="mr-2 h-4 w-4" />
                Download list
              </Button>
              <Button onClick={() => setEditing({ ...EMPTY_DRAFT })}>
                <Plus className="mr-2 h-4 w-4" />
                Add someone
              </Button>
            </>
          )
        }
      />

      {!event ? (
        <NoEventYet />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Guests" value={stats.guests} hint={event.guest_capacity ? `of ${event.guest_capacity}` : undefined} />
            <Stat label="Hosts & team" value={stats.team} />
            <Stat label="Rooms assigned" value={`${stats.roomed}/${attending.length}`} />
            <Stat label="Waivers signed" value={`${stats.waivers}/${attending.length}`} />
            <Stat label="Dietary needs" value={stats.dietary} />
            <Stat label="Waitlist" value={stats.waitlist} />
          </div>

          <RegistrationCard event={event} />

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-lg">Guest list</CardTitle>
              <CardDescription>
                Pick a cabin for each person. Changes save as you make them.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {guests.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No one yet. Add your first guest, or open registration and share the link.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="py-2 pr-3 font-medium">Name</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 pr-3 font-medium">Cabin</th>
                        <th className="py-2 pr-3 font-medium">Room or bed</th>
                        <th className="py-2 pr-3 font-medium">Waiver</th>
                        <th className="py-2 pr-3 font-medium">Needs</th>
                        <th className="py-2 font-medium" />
                      </tr>
                    </thead>
                    <tbody>
                      {guests.map((g) => (
                        <tr
                          key={g.id}
                          className={`border-b border-border/60 ${g.status === "cancelled" ? "opacity-50" : ""}`}
                        >
                          <td className="py-2 pr-3">
                            <p className="font-medium">{g.full_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {g.guest_type !== "guest" && `${TYPE_LABEL[g.guest_type]} · `}
                              {g.email ?? "No email"}
                            </p>
                          </td>
                          <td className="py-2 pr-3">
                            <Select
                              value={g.status}
                              onValueChange={(v) =>
                                patch.mutate({ id: g.id, fields: { status: v as Guest["status"] } })
                              }
                            >
                              <SelectTrigger className="h-8 w-32" aria-label={`Status for ${g.full_name}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Object.entries(STATUS_LABEL).map(([k, label]) => (
                                  <SelectItem key={k} value={k}>
                                    {label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="py-2 pr-3">
                            <Select
                              value={g.cabin_id ?? NONE}
                              onValueChange={(v) =>
                                patch.mutate({ id: g.id, fields: { cabin_id: v === NONE ? null : v } })
                              }
                            >
                              <SelectTrigger className="h-8 w-44" aria-label={`Cabin for ${g.full_name}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={NONE}>Not assigned</SelectItem>
                                {cabins
                                  .filter((c) => c.sleeps_guests)
                                  .map((c) => (
                                    <SelectItem key={c.id} value={c.id}>
                                      {c.name} ({occupancy.get(c.id) ?? 0}/{c.beds} beds)
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="py-2 pr-3">
                            <Input
                              key={`${g.id}-${g.room_label ?? ""}`}
                              defaultValue={g.room_label ?? ""}
                              placeholder="e.g. King room"
                              aria-label={`Room for ${g.full_name}`}
                              className="h-8 w-36"
                              onBlur={(e) => {
                                const v = e.target.value.trim() || null;
                                if (v !== g.room_label) patch.mutate({ id: g.id, fields: { room_label: v } });
                              }}
                            />
                          </td>
                          <td className="py-2 pr-3">
                            <Checkbox
                              checked={g.waiver_signed}
                              aria-label={`Waiver signed for ${g.full_name}`}
                              onCheckedChange={(v) =>
                                patch.mutate({ id: g.id, fields: { waiver_signed: v === true } })
                              }
                            />
                          </td>
                          <td className="py-2 pr-3">
                            <div className="flex flex-wrap gap-1">
                              {g.dietary && <Badge variant="outline">Diet</Badge>}
                              {g.allergies && <Badge variant="destructive">Allergy</Badge>}
                              {g.accessibility && <Badge variant="outline">Access</Badge>}
                              {g.roommate_request && <Badge variant="outline">Roommate</Badge>}
                              {g.source === "registration" && <Badge variant="secondary">Signed up</Badge>}
                            </div>
                          </td>
                          <td className="py-2 text-right">
                            <Button size="sm" variant="ghost" aria-label={`Edit ${g.full_name}`} onClick={() => setEditing({ ...g })}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Remove ${g.full_name}`}
                              onClick={() => {
                                if (window.confirm(`Remove ${g.full_name} from the list? This cannot be undone.`))
                                  remove.mutate(g.id);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-lg">Cabins at a glance</CardTitle>
              <CardDescription>Beds filled in each cabin for this retreat.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cabins
                .filter((c) => c.sleeps_guests)
                .map((c) => {
                  const here = attending.filter((g) => g.cabin_id === c.id);
                  const over = here.length > c.beds;
                  return (
                    <div key={c.id} className="rounded-lg border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">{c.name}</p>
                        <Badge variant={over ? "destructive" : here.length ? "default" : "outline"}>
                          {here.length}/{c.beds} beds
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {c.bedrooms} bedroom{c.bedrooms === 1 ? "" : "s"} · sleeps up to {c.max_guests}
                      </p>
                      {here.length > 0 && (
                        <p className="mt-2 text-sm">{here.map((g) => g.full_name).join(", ")}</p>
                      )}
                      {over && (
                        <p className="mt-1 text-xs text-destructive">
                          More people than beds. Guests here will share a bed.
                        </p>
                      )}
                    </div>
                  );
                })}
            </CardContent>
          </Card>
        </>
      )}

      <GuestDialog
        draft={editing}
        cabins={cabins}
        roomTypes={roomTypes.map((r) => ({ id: r.id, name: r.name }))}
        saving={save.isPending}
        onChange={setEditing}
        onSave={() => editing && save.mutate(editing)}
      />
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string | undefined }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-2xl font-semibold">
          {value} {hint && <span className="text-sm font-normal text-muted-foreground">{hint}</span>}
        </p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

/** The one link a host shares so guests can add themselves, with an on/off switch. */
export function RegistrationCard({ event }: { event: RetreatEvent }) {
  const qc = useQueryClient();
  const link =
    typeof window !== "undefined"
      ? `${window.location.origin}/register/${event.registration_token}`
      : "";

  const update = useMutation({
    mutationFn: async (fields: Partial<RetreatEvent>) => {
      await must(db.from("retreat_events").update(fields).eq("id", event.id).select("id"));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-events"] }),
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="font-display text-lg">Guest registration link</CardTitle>
            <CardDescription>
              Guests do not need an account. They open the link, fill in one form, and land on
              your list.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="reg-open"
              checked={event.registration_open}
              onCheckedChange={(v) => update.mutate({ registration_open: v })}
            />
            <Label htmlFor="reg-open">{event.registration_open ? "Open" : "Closed"}</Label>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Input readOnly value={link} className="min-w-0 flex-1" aria-label="Registration link" />
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(link);
              toast.success("Link copied.");
            }}
          >
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div className="space-y-2">
            <Label htmlFor="reg-cap">Guest limit</Label>
            <Input
              id="reg-cap"
              type="number"
              min={1}
              key={`cap-${event.id}-${event.guest_capacity ?? ""}`}
              defaultValue={event.guest_capacity ?? ""}
              placeholder="No limit"
              onBlur={(e) => {
                const n = e.target.value ? Math.max(1, Number(e.target.value)) : null;
                if (n !== event.guest_capacity) update.mutate({ guest_capacity: n });
              }}
            />
            <p className="text-xs text-muted-foreground">Extra sign-ups join a waitlist.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg-note">Welcome note on the form</Label>
            <Textarea
              id="reg-note"
              rows={2}
              key={`note-${event.id}-${event.registration_note ?? ""}`}
              defaultValue={event.registration_note ?? ""}
              placeholder="A sentence or two your guests see at the top of the form."
              onBlur={(e) => {
                const v = e.target.value.trim() || null;
                if (v !== event.registration_note) update.mutate({ registration_note: v });
              }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function GuestDialog({
  draft,
  cabins,
  roomTypes,
  saving,
  onChange,
  onSave,
}: {
  draft: GuestDraft | null;
  cabins: Cabin[];
  roomTypes: { id: string; name: string }[];
  saving: boolean;
  onChange: (d: GuestDraft | null) => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const set = (fields: Partial<Guest>) => onChange({ ...draft, ...fields });
  const text = (key: keyof Guest) => ({
    value: (draft[key] as string | null | undefined) ?? "",
    onChange: (e: { target: { value: string } }) =>
      set({ [key]: e.target.value || null } as Partial<Guest>),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{draft.id ? "Edit guest" : "Add someone"}</DialogTitle>
          <DialogDescription>Only the name is required. Fill in the rest as you learn it.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" id="g-name">
            <Input
              id="g-name"
              value={draft.full_name}
              onChange={(e) => onChange({ ...draft, full_name: e.target.value })}
            />
          </Field>
          <Field label="Email" id="g-email">
            <Input id="g-email" type="email" {...text("email")} />
          </Field>
          <Field label="Phone" id="g-phone">
            <Input id="g-phone" {...text("phone")} />
          </Field>
          <Field label="Who are they?" id="g-type">
            <Select value={draft.guest_type ?? "guest"} onValueChange={(v) => set({ guest_type: v as Guest["guest_type"] })}>
              <SelectTrigger id="g-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TYPE_LABEL).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Cabin" id="g-cabin">
            <Select value={draft.cabin_id ?? NONE} onValueChange={(v) => set({ cabin_id: v === NONE ? null : v })}>
              <SelectTrigger id="g-cabin"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Not assigned</SelectItem>
                {cabins.filter((c) => c.sleeps_guests).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Room or bed" id="g-room">
            <Input id="g-room" {...text("room_label")} />
          </Field>
          <Field label="Room type they asked for" id="g-roomtype">
            <Select
              value={draft.accommodation_category_id ?? NONE}
              onValueChange={(v) => set({ accommodation_category_id: v === NONE ? null : v })}
            >
              <SelectTrigger id="g-roomtype"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>No preference</SelectItem>
                {roomTypes.map((r) => (
                  <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Payment to you" id="g-pay">
            <Select value={draft.payment_status ?? "unpaid"} onValueChange={(v) => set({ payment_status: v as Guest["payment_status"] })}>
              <SelectTrigger id="g-pay"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PAYMENT_LABEL).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Roommate request" id="g-roommate">
            <Input id="g-roommate" {...text("roommate_request")} />
          </Field>
          <Field label="Dietary needs" id="g-diet">
            <Input id="g-diet" {...text("dietary")} placeholder="Vegetarian, gluten free..." />
          </Field>
          <Field label="Allergies" id="g-allergy">
            <Input id="g-allergy" {...text("allergies")} />
          </Field>
          <Field label="Accessibility or mobility needs" id="g-access">
            <Input id="g-access" {...text("accessibility")} />
          </Field>
          <Field label="Emergency contact" id="g-ec">
            <Input id="g-ec" {...text("emergency_contact_name")} />
          </Field>
          <Field label="Emergency contact phone" id="g-ecp">
            <Input id="g-ecp" {...text("emergency_contact_phone")} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Arrival details" id="g-arrival">
              <Input id="g-arrival" {...text("arrival_notes")} placeholder="Driving, flight time, late arrival..." />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Private notes" id="g-notes">
              <Textarea id="g-notes" rows={2} {...text("notes")} />
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onChange(null)}>Cancel</Button>
          <Button onClick={onSave} disabled={saving || draft.full_name.trim().length < 1}>
            {draft.id ? "Save changes" : "Add to list"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
