// Per-retreat setup the team controls: venue option, agreed total, guest cap, the host,
// and the payment schedule the host sees on their Budget page.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, subDays } from "date-fns";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { db, must, errorMessage, type PaymentMilestone, type RetreatEvent } from "@/lib/db";
import { BALANCE_DUE_DAYS_BEFORE, VENUE_OPTIONS, dollars, estimateVenue } from "@/lib/rate-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type EventRow = RetreatEvent & { venue_option: string };

function toCents(v: string): number {
  return Math.round((Number(v.replace(/[^0-9.]/g, "")) || 0) * 100);
}

export function RetreatSetup() {
  const [eventId, setEventId] = useState<string>("");
  const { data: events = [] } = useQuery({
    queryKey: ["admin-events-lite"],
    queryFn: () => must<EventRow[]>(db.from("retreat_events").select("*").order("arrival_date")),
  });
  useEffect(() => {
    if (!eventId && events[0]) setEventId(events[0].id);
  }, [events, eventId]);
  const event = events.find((e) => e.id === eventId);

  if (events.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No retreats yet. Create one under Retreats first.
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="space-y-4">
      <Select value={eventId} onValueChange={setEventId}>
        <SelectTrigger className="w-full sm:w-96" aria-label="Retreat"><SelectValue /></SelectTrigger>
        <SelectContent>
          {events.map((e) => (
            <SelectItem key={e.id} value={e.id}>
              {e.name}{e.arrival_date ? ` · ${format(parseISO(e.arrival_date), "MMM d, yyyy")}` : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {event && <Booking key={event.id} event={event} />}
      {event && <Hosts event={event} />}
      {event && <Milestones event={event} />}
    </div>
  );
}

function Booking({ event }: { event: EventRow }) {
  const qc = useQueryClient();
  const [venue, setVenue] = useState(event.venue_option);
  const [fee, setFee] = useState(event.contracted_fee_cents != null ? String(event.contracted_fee_cents / 100) : "");
  const [cap, setCap] = useState(event.guest_capacity != null ? String(event.guest_capacity) : "");
  const est = event.arrival_date && event.departure_date
    ? estimateVenue(venue, event.arrival_date, event.departure_date, event.paying_guest_count + event.host_count + event.staff_count)
    : null;

  const save = useMutation({
    mutationFn: async () => {
      await must(
        db.from("retreat_events")
          .update({ venue_option: venue, contracted_fee_cents: fee.trim() ? toCents(fee) : null, guest_capacity: cap.trim() ? Number(cap) : null })
          .eq("id", event.id)
          .select("id"),
      );
    },
    onSuccess: () => {
      toast.success("Saved.");
      void qc.invalidateQueries({ queryKey: ["admin-events-lite"] });
      void qc.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">Booking</CardTitle>
        <CardDescription>What this host booked. Their Budget page starts from these numbers.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="rs-venue">Venue option</Label>
            <Select value={venue} onValueChange={setVenue}>
              <SelectTrigger id="rs-venue"><SelectValue /></SelectTrigger>
              <SelectContent>
                {VENUE_OPTIONS.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rs-fee">Agreed total (from the signed quote)</Label>
            <Input id="rs-fee" inputMode="decimal" value={fee} placeholder="10411" onChange={(e) => setFee(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rs-cap">Guest sign-up limit</Label>
            <Input id="rs-cap" type="number" min={1} max={62} value={cap} placeholder="31" onChange={(e) => setCap(e.target.value)} />
          </div>
        </div>
        {est && est.nights > 0 && (
          <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
            Rate card for these dates: {dollars(est.totalCents)} all in (lodging {dollars(est.lodgingCents)}, cleaning {dollars(est.cleaningCents)}, taxes and fees {dollars(est.taxCents)}). Deposit {dollars(est.depositCents)}. If the signed quote differs, the agreed total above is what the host sees.
          </p>
        )}
        <Button onClick={() => save.mutate()} disabled={save.isPending}>Save booking</Button>
      </CardContent>
    </Card>
  );
}

function Hosts({ event }: { event: EventRow }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const { data: members = [] } = useQuery({
    queryKey: ["event-members", event.id],
    queryFn: async () => {
      const rows = await must<{ user_id: string; role: string }[]>(
        db.from("event_memberships").select("user_id, role").eq("event_id", event.id),
      );
      if (rows.length === 0) return [];
      const profiles = await must<{ user_id: string; full_name: string | null; email: string | null }[]>(
        db.from("portal_profiles").select("user_id, full_name, email").in("user_id", rows.map((r) => r.user_id)),
      );
      return rows.map((r) => ({ ...r, profile: profiles.find((p) => p.user_id === r.user_id) ?? null }));
    },
  });
  const { data: pending = [] } = useQuery({
    queryKey: ["event-invites", event.id],
    queryFn: () => must<{ id: string; email: string }[]>(db.from("invites").select("id, email").eq("event_id", event.id).is("claimed_at", null)),
  });
  const invite = useMutation({
    mutationFn: async () => {
      await must(db.from("invites").insert({ email: email.trim().toLowerCase(), role: "host", event_id: event.id }).select("id"));
    },
    onSuccess: () => {
      toast.success("Host invited. Send them the portal link.");
      setEmail("");
      void qc.invalidateQueries({ queryKey: ["event-invites", event.id] });
      void qc.invalidateQueries({ queryKey: ["invites"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">Host</CardTitle>
        <CardDescription>Who can see and manage this retreat in the portal.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {members.length === 0 && pending.length === 0 && <p className="text-muted-foreground">No host yet.</p>}
        <ul className="space-y-1">
          {members.map((m) => (
            <li key={m.user_id + m.role}>{m.profile?.full_name ?? m.profile?.email ?? "Member"} <Badge variant="secondary" className="ml-1">{m.role}</Badge></li>
          ))}
          {pending.map((p) => (
            <li key={p.id}>{p.email} <Badge variant="outline" className="ml-1">invited, not signed in yet</Badge></li>
          ))}
        </ul>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="rs-host">Invite a host by email</Label>
            <Input id="rs-host" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button onClick={() => invite.mutate()} disabled={invite.isPending || !/^\S+@\S+\.\S+$/.test(email.trim())}>Invite</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Milestones({ event }: { event: EventRow }) {
  const qc = useQueryClient();
  const key = ["milestones", event.id];
  const { data: items = [] } = useQuery({
    queryKey: key,
    queryFn: () => must<PaymentMilestone[]>(db.from("payment_milestones").select("*").eq("event_id", event.id).order("sort_order").order("due_date")),
  });
  const [draft, setDraft] = useState({ label: "", amount: "", due: "", url: "" });
  const refresh = () => void qc.invalidateQueries({ queryKey: key });
  const onError = (e: unknown) => toast.error(errorMessage(e));

  const add = useMutation({
    mutationFn: async (rows: Partial<PaymentMilestone>[]) => {
      await must(db.from("payment_milestones").insert(rows.map((r) => ({ ...r, event_id: event.id }))).select("id"));
    },
    onSuccess: () => {
      setDraft({ label: "", amount: "", due: "", url: "" });
      refresh();
    },
    onError,
  });
  const patch = useMutation({
    mutationFn: async (a: { id: string; fields: Partial<PaymentMilestone> }) => {
      await must(db.from("payment_milestones").update(a.fields).eq("id", a.id).select("id"));
    },
    onSuccess: refresh,
    onError,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      await must(db.from("payment_milestones").delete().eq("id", id).select("id"));
    },
    onSuccess: refresh,
    onError,
  });

  function standard() {
    const total = event.contracted_fee_cents;
    if (!total || !event.arrival_date) {
      toast.error("Save the agreed total and the retreat dates first.");
      return;
    }
    const deposit = Math.round(total / 4 / 100) * 100;
    add.mutate([
      { label: "Deposit to hold your dates", amount_cents: deposit, due_date: format(new Date(), "yyyy-MM-dd"), sort_order: 1 },
      {
        label: "Balance (charged automatically)",
        amount_cents: total - deposit,
        due_date: format(subDays(parseISO(event.arrival_date), BALANCE_DUE_DAYS_BEFORE), "yyyy-MM-dd"),
        sort_order: 2,
      },
    ]);
  }
  const payUrlOk = !draft.url.trim() || draft.url.trim().startsWith("https://");

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">Payment schedule</CardTitle>
        <CardDescription>
          The host sees this list. Mark a line paid when the money arrives in CreaitOS. Payments are still taken in CreaitOS, not here.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {items.length === 0 ? (
          <Button variant="outline" onClick={standard} disabled={add.isPending}>
            Add the standard schedule (deposit now, balance 30 days before arrival)
          </Button>
        ) : (
          <ul className="divide-y divide-border/60">
            {items.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="font-medium">{m.label} · {dollars(m.amount_cents)}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.due_date ? `Due ${format(parseISO(m.due_date), "MMM d, yyyy")}` : "No date"}
                    {m.pay_url && " · has a pay link"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={m.status}
                    onValueChange={(v) => patch.mutate({ id: m.id, fields: { status: v as PaymentMilestone["status"], paid_at: v === "paid" ? new Date().toISOString() : null } })}
                  >
                    <SelectTrigger className="h-8 w-28" aria-label={`Status of ${m.label}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="due">Due</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="waived">Waived</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" variant="ghost" aria-label={`Delete ${m.label}`} onClick={() => window.confirm("Delete this line?") && remove.mutate(m.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_120px_150px]">
          <Input value={draft.label} aria-label="Line name" placeholder="Extra guests, catering deposit..." onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          <Input value={draft.amount} inputMode="decimal" aria-label="Amount in dollars" placeholder="Amount" onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
          <Input type="date" value={draft.due} aria-label="Due date" onChange={(e) => setDraft({ ...draft, due: e.target.value })} />
          <Input className="sm:col-span-2" value={draft.url} aria-label="Pay link" placeholder="Pay link from CreaitOS (optional, https://...)" onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
          <Button
            variant="outline"
            disabled={add.isPending || !draft.label.trim() || !payUrlOk}
            onClick={() => add.mutate([{ label: draft.label.trim(), amount_cents: toCents(draft.amount), due_date: draft.due || null, pay_url: draft.url.trim() || null, sort_order: items.length + 1 }])}
          >
            <Plus className="mr-1 h-4 w-4" /> Add line
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
