import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { CheckCircle2, ExternalLink, Plus, Trash2 } from "lucide-react";
import { db, must, errorMessage, type Guest, type PaymentMilestone } from "@/lib/db";
import { packagesQuery } from "@/lib/queries";
import { VENUE_OPTIONS, dollars, estimateVenue } from "@/lib/rate-card";
import { NoEventYet, RetreatPageHeader, useCurrentEvent } from "@/components/event-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/budget")({
  head: () => ({
    meta: [
      { title: "Budget & Pricing — Trembly Bald" },
      { name: "description", content: "Your venue cost, payments, and your own retreat budget." },
    ],
  }),
  component: BudgetPage,
});

interface Line {
  id: string;
  category: string;
  label: string;
  amount_cents: number;
  direction: "cost" | "income";
}

const COST_CATEGORIES = ["Food", "Facilitators", "Activities", "Travel", "Marketing", "Supplies", "Other"];

function BudgetPage() {
  const { event, events, isLoading, select } = useCurrentEvent();
  const qc = useQueryClient();
  const linesKey = ["budget-lines", event?.id];

  const { data: lines = [] } = useQuery({
    queryKey: linesKey,
    enabled: !!event,
    queryFn: () =>
      must<Line[]>(
        db.from("event_financial_line_items").select("id, category, label, amount_cents, direction")
          .eq("event_id", event!.id).order("created_at"),
      ),
  });
  const { data: milestones = [] } = useQuery({
    queryKey: ["milestones", event?.id],
    enabled: !!event,
    queryFn: () =>
      must<PaymentMilestone[]>(
        db.from("payment_milestones").select("*").eq("event_id", event!.id).order("sort_order").order("due_date"),
      ),
  });
  const { data: guests = [] } = useQuery({
    queryKey: ["guests", event?.id],
    enabled: !!event,
    queryFn: () => must<Guest[]>(db.from("guests").select("*").eq("event_id", event!.id).order("created_at")),
  });
  const { data: packages = [] } = useQuery(packagesQuery);

  const onError = (e: unknown) => toast.error(errorMessage(e));
  const refresh = () => qc.invalidateQueries({ queryKey: linesKey });

  const addLine = useMutation({
    mutationFn: async (line: Omit<Line, "id">) => {
      await must(
        db.from("event_financial_line_items")
          .insert({ ...line, event_id: event!.id, is_estimate: true }).select("id"),
      );
    },
    onSuccess: () => void refresh(),
    onError,
  });
  const removeLine = useMutation({
    mutationFn: async (id: string) => {
      await must(db.from("event_financial_line_items").delete().eq("id", id).select("id"));
    },
    onSuccess: () => void refresh(),
    onError,
  });
  const setOption = useMutation({
    mutationFn: async (venue_option: string) => {
      await must(db.from("retreat_events").update({ venue_option }).eq("id", event!.id).select("id"));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-events"] }),
    onError,
  });

  if (isLoading) return null;
  if (!event) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <RetreatPageHeader title="Budget & Pricing" intro="Your venue cost, payments and your own retreat budget." events={events} event={event} onSelect={select} />
        <NoEventYet />
      </div>
    );
  }

  const venueOptionId = (event as unknown as { venue_option?: string }).venue_option ?? "full_campus";
  const attending = guests.filter((g) => g.status !== "cancelled" && g.status !== "waitlist");
  const estimate = estimateVenue(venueOptionId, event.arrival_date, event.departure_date, attending.length);
  const signed = event.contracted_fee_cents != null ? Number(event.contracted_fee_cents) : null;
  const venueCents = signed ?? estimate?.totalCents ?? 0;

  const costs = lines.filter((l) => l.direction === "cost");
  const income = lines.filter((l) => l.direction === "income");
  const costTotal = costs.reduce((s, l) => s + Number(l.amount_cents), 0) + venueCents;
  const ticketIncome = attending.reduce((s, g) => s + Number(g.ticket_price_cents ?? 0), 0);
  const incomeTotal = income.reduce((s, l) => s + Number(l.amount_cents), 0) + ticketIncome;
  const profit = incomeTotal - costTotal;
  const payingGuests = attending.filter((g) => g.guest_type === "guest").length;
  const paid = milestones.filter((m) => m.status === "paid").reduce((s, m) => s + Number(m.amount_cents), 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <RetreatPageHeader
        title="Budget & Pricing"
        intro="What the venue costs, what you have paid, and your own running budget for the retreat."
        events={events}
        event={event}
        onSelect={select}
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <Tile label="Planned income" value={dollars(incomeTotal)} />
        <Tile label="Planned costs" value={dollars(costTotal)} />
        <Tile label={profit >= 0 ? "Planned profit" : "Planned shortfall"} value={dollars(Math.abs(profit))} tone={profit >= 0 ? "good" : "bad"} />
        <Tile label="Break-even per guest" value={payingGuests > 0 ? dollars(Math.ceil(costTotal / payingGuests / 100) * 100) : "—"} hint={payingGuests > 0 ? `${payingGuests} guests` : "Add guests first"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Venue</CardTitle>
            <CardDescription>
              {signed != null
                ? "The total from your signed agreement."
                : "An estimate from the rate card. Your quote from the Trembly Bald team is the final number."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {signed == null && (
              <Select value={venueOptionId} onValueChange={(v) => setOption.mutate(v)}>
                <SelectTrigger aria-label="Venue option"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VENUE_OPTIONS.map((o) => (
                    <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {signed != null ? (
              <Row label="Venue total" value={dollars(signed)} strong />
            ) : estimate ? (
              <>
                {estimate.weeknights > 0 && (
                  <Row label={`${estimate.weeknights} night${estimate.weeknights === 1 ? "" : "s"} Sunday to Thursday`} value={dollars(estimate.weeknights * estimate.option.weeknightCents)} />
                )}
                {estimate.weekendNights > 0 && (
                  <Row label={`${estimate.weekendNights} night${estimate.weekendNights === 1 ? "" : "s"} Friday and Saturday`} value={dollars(estimate.weekendNights * estimate.option.weekendCents)} />
                )}
                {estimate.extraGuestCents > 0 && (
                  <Row label={`${estimate.extraGuests} guests over ${estimate.option.includedGuests}`} value={dollars(estimate.extraGuestCents)} />
                )}
                <Row label="Cleaning" value={dollars(estimate.cleaningCents)} />
                <Row label="Taxes and state fee" value={dollars(estimate.taxCents + estimate.stateFeeCents)} />
                <Row label="Estimated venue total" value={dollars(estimate.totalCents)} strong />
                <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
                  Deposit to hold your dates: <strong className="text-foreground">{dollars(estimate.depositCents)}</strong>. The
                  balance is charged automatically
                  {estimate.balanceDue ? ` on ${format(estimate.balanceDue, "MMMM d, yyyy")}` : ""}, 30 days before arrival.
                </p>
                {!estimate.meetsMinimum && <p className="text-xs text-destructive">The minimum stay is two nights.</p>}
              </>
            ) : (
              <p className="text-muted-foreground">Your dates are not set yet.</p>
            )}
            <p className="text-xs text-muted-foreground">
              Cancellation and refund terms are the ones in your signed agreement.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Payments to Trembly Bald</CardTitle>
            <CardDescription>
              {milestones.length ? `${dollars(paid)} paid so far.` : "Your payment schedule shows here once your booking is confirmed."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {milestones.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing scheduled yet.</p>
            ) : (
              <ul className="divide-y divide-border/60 text-sm">
                {milestones.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-medium">{m.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.status === "paid"
                          ? `Paid${m.paid_at ? ` ${format(parseISO(m.paid_at), "MMM d, yyyy")}` : ""}`
                          : m.due_date
                            ? `Due ${format(parseISO(m.due_date), "MMM d, yyyy")}`
                            : "Due date to come"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums">{dollars(Number(m.amount_cents))}</span>
                      {m.status === "paid" ? (
                        <Badge><CheckCircle2 className="mr-1 h-3 w-3" />Paid</Badge>
                      ) : m.status === "waived" ? (
                        <Badge variant="secondary">Waived</Badge>
                      ) : m.pay_url?.startsWith("https://") ? (
                        <Button asChild size="sm">
                          <a href={m.pay_url} target="_blank" rel="noopener noreferrer">
                            Pay <ExternalLink className="ml-1 h-3 w-3" />
                          </a>
                        </Button>
                      ) : (
                        <Badge variant="outline">Due</Badge>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LineCard
          title="Your other costs"
          description="Food, facilitators, activities, marketing and anything else you are paying for."
          lines={costs}
          categories={COST_CATEGORIES}
          onAdd={(l) => addLine.mutate({ ...l, direction: "cost" })}
          onRemove={(id) => removeLine.mutate(id)}
        />
        <LineCard
          title="Your income"
          description={
            ticketIncome > 0
              ? `Ticket prices on your guest list add up to ${dollars(ticketIncome)}. Add sponsors or other income here.`
              : "Ticket sales, sponsors and other income. Tip: the Profitability Simulator helps you choose ticket prices."
          }
          lines={income}
          categories={["Tickets", "Sponsors", "Other"]}
          onAdd={(l) => addLine.mutate({ ...l, direction: "income" })}
          onRemove={(id) => removeLine.mutate(id)}
        />
      </div>

      {packages.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Want planning help?</CardTitle>
            <CardDescription>
              Optional. These are add-ons to your venue booking, quoted separately by the Trembly Bald team.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-3">
            {packages.map((p) => (
              <div key={p.id} className="flex flex-col rounded-lg border border-border p-4">
                <p className="font-display text-base">{p.name}</p>
                <p className="mt-1 flex-1 text-xs text-muted-foreground">
                  {(p.description ?? "").replace(/^Optional planning add-on\.\s*/, "")}
                </p>
                <p className="mt-3 text-sm font-medium">From {dollars(Number(p.base_price_cents))}</p>
                <Button asChild size="sm" variant="outline" className="mt-3">
                  <Link to="/messages" search={{ draft: `I would like to hear more about ${p.name}.` }}>
                    Ask about this
                  </Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Tile({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "good" | "bad" }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className={`text-2xl font-semibold ${tone === "bad" ? "text-destructive" : tone === "good" ? "text-primary" : ""}`}>{value}</p>
        <p className="text-xs text-muted-foreground">{label}{hint ? ` · ${hint}` : ""}</p>
      </CardContent>
    </Card>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${strong ? "border-t border-border pt-2 font-semibold" : ""}`}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function LineCard({
  title,
  description,
  lines,
  categories,
  onAdd,
  onRemove,
}: {
  title: string;
  description: string;
  lines: Line[];
  categories: string[];
  onAdd: (l: { category: string; label: string; amount_cents: number }) => void;
  onRemove: (id: string) => void;
}) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "Other");
  const total = lines.reduce((s, l) => s + Number(l.amount_cents), 0);
  const cents = Math.round(Number(amount) * 100);
  const valid = label.trim().length > 0 && Number.isFinite(cents) && cents > 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {lines.length > 0 && (
          <ul className="divide-y divide-border/60">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2">
                <span>
                  {l.label} <span className="text-xs text-muted-foreground">· {l.category}</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="tabular-nums">{dollars(Number(l.amount_cents))}</span>
                  <Button size="sm" variant="ghost" aria-label={`Remove ${l.label}`} onClick={() => onRemove(l.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </span>
              </li>
            ))}
            <li className="flex items-center justify-between py-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{dollars(total)}</span>
            </li>
          </ul>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <Input className="min-w-0 flex-1" value={label} placeholder="What is it?" aria-label="Description" onChange={(e) => setLabel(e.target.value)} />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-32" aria-label="Category"><SelectValue /></SelectTrigger>
            <SelectContent>
              {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input className="w-28" type="number" min={0} step="0.01" value={amount} placeholder="$" aria-label="Amount in dollars" onChange={(e) => setAmount(e.target.value)} />
          <Button
            disabled={!valid}
            onClick={() => {
              onAdd({ category, label: label.trim(), amount_cents: cents });
              setLabel("");
              setAmount("");
            }}
          >
            <Plus className="mr-1 h-4 w-4" />
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
