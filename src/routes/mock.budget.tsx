import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Check, Minus, Plus } from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useMock } from "@/lib/mock/mock-context";
import { CAMPUS_OPTIONS, type CampusId, type MealType } from "@/lib/mock/fixtures";
import { CATERERS, catererRateFor } from "@/lib/mock/catalogs";
import type { CateringPlanMealLine } from "@/lib/mock/catering-plan";
import {
  MEAL_LABELS,
  dinerCount,
  formatDateRange,
  overnightHeadcount,
  planningCapacity,
  summarize,
  validateDates,
  venueBreakdownForDays,
} from "@/lib/mock/mock-calc";
import { formatCents } from "@/lib/calculations";
import { Switch } from "@/components/ui/switch";

const MEAL_ORDER: MealType[] = ["breakfast", "regular_lunch", "light_lunch", "dinner"];

export const Route = createFileRoute("/mock/budget")({
  head: () => ({
    meta: [
      { title: "Budget & Pricing — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Sample budget, venue option, catering and profit estimates for The Reset Retreat, a fictional preview.",
      },
      { property: "og:title", content: "Budget & Pricing — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample budget estimates for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockBudgetPage,
});

function MockBudgetPage() {
  return (
    <HostChrome>
      <BudgetContent />
    </HostChrome>
  );
}

function BudgetContent() {
  const { state, setHeadcount, setPreferredCatererId, setCampusId, setDates, setDoubleOccupancy } =
    useMock();
  const s = summarize(state);
  const diners = dinerCount(state);
  const overnight = overnightHeadcount(state);
  const v = s.venue;
  const [inputArrival, setInputArrival] = useState(state.arrivalDate);
  const [inputDeparture, setInputDeparture] = useState(state.departureDate);
  const [dateError, setDateError] = useState<string | null>(null);

  // Keep the date inputs in step with shared state, including Reset demo when dates are unchanged.
  useEffect(() => {
    setInputArrival(state.arrivalDate);
    setInputDeparture(state.departureDate);
    setDateError(null);
  }, [state]);

  function onDateChange(arrival: string, departure: string) {
    setInputArrival(arrival);
    setInputDeparture(departure);
    const result = validateDates(arrival, departure);
    if (result.valid) {
      setDateError(null);
      setDates(arrival, departure);
    } else {
      setDateError(result.error ?? "Invalid dates.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Budget & Pricing</h1>
        <p className="text-sm text-muted-foreground">
          Change the guest count or venue option and every estimate below recalculates immediately.
        </p>
      </div>

      {s.overPlanningCapacity && (
        <div className="flex items-start gap-3 rounded-lg border border-burnt/40 bg-burnt/5 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burnt" />
          <p>
            {overnight} overnight attendees is above the {s.planningCapacity} estimated rooming
            capacity for {v.campusName}. Rooming stays subject to Trembly Bald confirmation.
          </p>
        </div>
      )}

      {s.roomingSubjectToConfirmation && (
        <div className="flex items-start gap-3 rounded-lg border border-accent/40 bg-accent/5 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <p>
            {v.campusName} shares property with other guests. Your {overnight} overnight attendees (
            {state.headcount} guests + {state.hosts} host) are subject to rooming confirmation by
            Trembly Bald.
          </p>
        </div>
      )}

      {/* Venue option selector */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base">Venue option</CardTitle>
          <CardDescription>
            Separate from your package. Sample estimate rates, billed per day.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CAMPUS_OPTIONS.map((opt) => {
            const selected = state.campusId === opt.id;
            const days = s.days;
            const vb = venueBreakdownForDays(opt.id, days, state.openingDiscountApplied);
            const cap = planningCapacity(opt.beds, state.doubleOccupancy);
            const overCap = overnight > cap;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCampusId(opt.id as CampusId)}
                aria-pressed={selected}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  selected ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{opt.name}</span>
                  {selected ? (
                    <Badge className="gap-1">
                      <Check className="h-3 w-3" />
                      Selected
                    </Badge>
                  ) : (
                    <Badge variant="outline">Select</Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{opt.description}</p>
                <p className="mt-1 text-xs font-medium">{opt.idealFor}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {opt.bedrooms} bedrooms · {opt.beds} beds
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Estimated rooming capacity: {cap}
                  {state.doubleOccupancy ? " (double occupancy)" : " (single occupancy)"}
                </p>
                {overCap && (
                  <Badge variant="outline" className="mt-2">
                    Needs rooming review
                  </Badge>
                )}
                <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                  {opt.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-1">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 space-y-0.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Standard rate</span>
                    <span>{formatCents(opt.standardDailyRateCents)} / day</span>
                  </div>
                  {vb.openingDiscountApplied ? (
                    <>
                      <div className="flex justify-between text-primary">
                        <span>{vb.openingDiscountLabel}</span>
                        <span>−{formatCents(vb.openingDiscountPerDayCents)} / day</span>
                      </div>
                      <div className="flex justify-between text-xs text-primary/80">
                        <span>Total discount ({days} days)</span>
                        <span>−{formatCents(vb.openingDiscountCents)}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground">
                      Opening discount not applied to this quote
                    </p>
                  )}
                  <div className="flex justify-between font-medium">
                    <span>Effective rate</span>
                    <span>{formatCents(vb.effectiveDailyRateCents)} / day</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Net ({days} days)</span>
                    <span>{formatCents(vb.netSubtotalCents)}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Retreat dates — the single source for duration */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base">Retreat dates</CardTitle>
          <CardDescription>
            Your dates drive the venue total, catering and calendar. Four days is the recommended
            length. Allowed range: 3–14 calendar days — arrival and departure both count.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="arrival-date">Arrival date</Label>
              <Input
                id="arrival-date"
                type="date"
                value={inputArrival}
                onChange={(e) => onDateChange(e.target.value, inputDeparture)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="departure-date">Departure date</Label>
              <Input
                id="departure-date"
                type="date"
                value={inputDeparture}
                onChange={(e) => onDateChange(inputArrival, e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>
              {s.days} calendar day{s.days === 1 ? "" : "s"} · {s.nights} night
              {s.nights === 1 ? "" : "s"}
            </span>
            {s.days === 4 && <Badge variant="outline">Recommended length</Badge>}
          </div>
          {dateError && (
            <div className="flex items-start gap-2 rounded-lg border border-burnt/40 bg-burnt/5 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burnt" />
              <div>
                <p>{dateError}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Estimates below use your last valid dates (
                  {formatDateRange(state.arrivalDate, state.departureDate)}). Fix the dates above to
                  recalculate.
                </p>
              </div>
            </div>
          )}
          <SampleNote>
            Sample dates for demonstration. The signed contract governs the actual retreat dates.
          </SampleNote>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">Paying guests</CardTitle>
            <CardDescription>
              Retreat Experience · {s.nights} nights, {s.days} days
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Remove one guest"
                onClick={() => setHeadcount(state.headcount - 1)}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min={0}
                aria-label="Paying guests"
                className="w-24 text-center text-lg font-semibold"
                value={state.headcount}
                onChange={(e) => setHeadcount(Number(e.target.value))}
              />
              <Button
                variant="outline"
                size="icon"
                aria-label="Add one guest"
                onClick={() => setHeadcount(state.headcount + 1)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Diners receiving meals: {diners} ({state.headcount} guests + {state.hosts} host)
            </p>
            <p className="text-xs text-muted-foreground">
              Overnight attendees: {overnight} ({state.headcount} guests + {state.hosts} host,
              rooming only). Ticket revenue uses paying guests only.
            </p>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="double-occupancy-budget" className="text-sm font-medium">
                  Double occupancy
                </Label>
                <p className="text-xs text-muted-foreground">
                  Planning only. Off = one person per bed.
                </p>
              </div>
              <Switch
                id="double-occupancy-budget"
                aria-label="Double occupancy"
                checked={state.doubleOccupancy}
                onCheckedChange={(checked) => setDoubleOccupancy(checked)}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">Catering plan</CardTitle>
            <CardDescription>
              Pick a caterer to price your meals. Each caterer's rates fill in the line items below.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATERERS.map((c) => {
              const selected = state.preferredCatererId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPreferredCatererId(selected ? null : c.id)}
                  aria-pressed={selected}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    selected ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{c.name}</span>
                    {selected ? (
                      <Badge className="gap-1">
                        <Check className="h-3 w-3" />
                        Selected
                      </Badge>
                    ) : (
                      <Badge variant="outline">Select</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>
                  <ul className="mt-2 space-y-0.5 text-xs">
                    {MEAL_ORDER.map((mt) => {
                      const rate = catererRateFor(c, mt);
                      return (
                        <li key={mt} className="flex justify-between">
                          <span className="text-muted-foreground">{MEAL_LABELS[mt]}</span>
                          <span className="font-medium">
                            {rate ? `${formatCents(rate.rate_cents)} / diner` : "Quote required"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {selected && (
                    <p className="mt-2 font-display text-base">{formatCents(s.cateringCents)}</p>
                  )}
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base">Experiences &amp; add-ons</CardTitle>
          <CardDescription>
            Each experience is priced the way it is billed: per person or per group session. Sample
            estimates.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {s.services.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No experiences selected. Add them in Build and Design My Retreat.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Experience</th>
                  <th className="py-2 font-medium">Billing</th>
                  <th className="py-2 font-medium">Calculation</th>
                  <th className="py-2 text-right font-medium">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {s.services.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2">{l.name}</td>
                    <td className="py-2 text-xs text-muted-foreground">
                      {l.billing === "per_person" ? "Per person" : "Per group session"}
                    </td>
                    <td className="py-2 text-xs text-muted-foreground">{l.basis}</td>
                    <td className="py-2 text-right">
                      {l.cents !== null ? (
                        formatCents(l.cents)
                      ) : (
                        <span className="text-accent">Request a quote</span>
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="py-2" colSpan={3}>
                    Experiences total (priced items)
                  </td>
                  <td className="py-2 text-right">{formatCents(s.servicesCents)}</td>
                </tr>
              </tbody>
            </table>
          )}
          {s.unpricedExperienceCount > 0 && (
            <p className="mt-2 text-xs text-accent">
              {s.unpricedExperienceCount} experience
              {s.unpricedExperienceCount === 1 ? " awaits" : "s await"} a quote and{" "}
              {s.unpricedExperienceCount === 1 ? "is" : "are"} not included in the total.
            </p>
          )}
          <SampleNote>Sample rates for demonstration. Trembly will confirm pricing.</SampleNote>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">Catering breakdown</CardTitle>
            <CardDescription>
              {s.catering.lines.length} meal services · {s.catering.totalCovers} covers
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Day</th>
                  <th className="py-2 font-medium">Meal</th>
                  <th className="py-2 font-medium">Caterer</th>
                  <th className="py-2 text-right font-medium">Diners</th>
                  <th className="py-2 text-right font-medium">Rate</th>
                  <th className="py-2 text-right font-medium">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {s.catering.lines.map((l: CateringPlanMealLine) => (
                  <tr key={`${l.date}-${l.mealType}`}>
                    <td className="py-2 text-xs text-muted-foreground">Day {l.dayNumber}</td>
                    <td className="py-2">
                      {l.label}
                      {l.minimumApplied && (
                        <span className="ml-1 text-xs text-muted-foreground">(min)</span>
                      )}
                    </td>
                    <td className="py-2 text-xs">
                      {l.catererName ?? <span className="text-accent">Select a caterer</span>}
                    </td>
                    <td className="py-2 text-right">{l.covers}</td>
                    <td className="py-2 text-right">
                      {l.rateCents !== null ? formatCents(l.rateCents) : "—"}
                    </td>
                    <td className="py-2 text-right">
                      {l.subtotalCents !== null ? formatCents(l.subtotalCents) : "Quote req."}
                    </td>
                  </tr>
                ))}
                {s.catering.staffingCents > 0 && (
                  <tr>
                    <td className="py-2" colSpan={5}>
                      Staffing
                    </td>
                    <td className="py-2 text-right">{formatCents(s.catering.staffingCents)}</td>
                  </tr>
                )}
                {s.catering.deliveryCents > 0 && (
                  <tr>
                    <td className="py-2" colSpan={5}>
                      Delivery
                    </td>
                    <td className="py-2 text-right">{formatCents(s.catering.deliveryCents)}</td>
                  </tr>
                )}
                {s.catering.serviceFeeCents > 0 && (
                  <tr>
                    <td className="py-2" colSpan={5}>
                      Service fee
                    </td>
                    <td className="py-2 text-right">{formatCents(s.catering.serviceFeeCents)}</td>
                  </tr>
                )}
                <tr className="font-semibold">
                  <td className="py-2" colSpan={5}>
                    Catering total
                  </td>
                  <td className="py-2 text-right">{formatCents(s.cateringCents)}</td>
                </tr>
              </tbody>
            </table>
            {s.hasUnpricedCatering && (
              <p className="mt-2 text-xs text-accent">
                {s.catering.unpricedCount} meal service
                {s.catering.unpricedCount === 1 ? "" : "s"} not yet priced — pick a caterer above.
              </p>
            )}
            <SampleNote>
              Sample rates from each caterer's rate card. Trembly will confirm pricing.
            </SampleNote>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">Estimated profit</CardTitle>
            <CardDescription>Sample ticket mix, sample costs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row
              label={`Venue · ${v.campusName} (${v.days} days × ${formatCents(v.standardDailyRateCents)}/day)`}
              value={formatCents(v.grossCents)}
            />
            {v.openingDiscountApplied && (
              <Row
                label={`${v.openingDiscountLabel} · ${formatCents(v.openingDiscountPerDayCents)}/day`}
                value={`−${formatCents(v.openingDiscountCents)}`}
              />
            )}
            <Row
              label={`Venue subtotal (net · ${formatCents(v.effectiveDailyRateCents)}/day)`}
              value={formatCents(s.venueNetCents)}
            />
            <Row label="Cleaning & turnover · To be confirmed" value="TBD" muted />
            <Row label="Marketing allowance" value={formatCents(s.marketingCents)} />
            <Row label="Catering" value={formatCents(s.cateringCents)} />
            <Row
              label={
                s.unpricedExperienceCount > 0
                  ? `Experiences (${s.unpricedExperienceCount} awaiting quote, excluded)`
                  : "Experiences"
              }
              value={formatCents(s.servicesCents)}
            />
            <Row label="Processing (3%)" value={formatCents(s.processingFeeCents)} />
            <div className="border-t border-border pt-2">
              <Row label="Projected ticket revenue" value={formatCents(s.revenueCents)} />
              <Row label="Total expenses" value={formatCents(s.totalExpensesCents)} />
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
              <span>Estimated profit</span>
              <span>{formatCents(s.profitCents)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Margin {s.marginPct}% · cost per guest {formatCents(s.costPerGuestCents)}
            </p>
            <p className="text-xs text-muted-foreground">
              This estimate excludes any unconfirmed cleaning fee. Cleaning scope and any fee are to
              be confirmed.
            </p>
            <SampleNote>
              Ticket revenue uses the average sample accommodation price (
              {formatCents(s.averageTicketCents)}). Not a profit guarantee.
            </SampleNote>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={muted ? "text-muted-foreground italic" : ""}>{value}</span>
    </div>
  );
}
