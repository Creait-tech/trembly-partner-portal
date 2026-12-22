import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, BedDouble, Check } from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useMock } from "@/lib/mock/mock-context";
import { PROCESSING_FEE_PCT, SIM_DEFAULT_SOLD, SIM_TIERS, type SimTier } from "@/lib/mock/fixtures";
import { bedPlanningWarning, summarize, tierScenario } from "@/lib/mock/mock-calc";
import { formatCents } from "@/lib/calculations";

export const Route = createFileRoute("/mock/simulator")({
  head: () => ({
    meta: [
      { title: "Profitability Simulator — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Sample profitability simulator for The Reset Retreat. Compare same-price and accommodation-based scenarios without changing the quote.",
      },
      { property: "og:title", content: "Profitability Simulator — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample profitability simulator for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockSimulatorPage,
});

// Scenario-only guardrails. Not inventory: they only keep inputs sane.
const SANITY_CAP = 200;
const MAX_PRICE_DOLLARS = 20000;

function clampCount(raw: number | string, min: number, max: number): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampDollars(raw: number | string): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_PRICE_DOLLARS, Math.max(0, Math.round(n * 100) / 100));
}

function initialPrices(): Record<string, string> {
  return Object.fromEntries(SIM_TIERS.map((t) => [t.id, String(t.suggestedPriceCents / 100)]));
}

function initialSold(): Record<string, string> {
  return Object.fromEntries(SIM_TIERS.map((t) => [t.id, String(SIM_DEFAULT_SOLD[t.id] ?? 0)]));
}

function MockSimulatorPage() {
  return (
    <HostChrome>
      <SimulatorContent />
    </HostChrome>
  );
}

function SimulatorContent() {
  const { state } = useMock();
  const s = summarize(state);
  const exclusive = state.campusId === "exclusive";

  const [mode, setMode] = useState<"same" | "accommodation">("same");

  // Mode 1 — same price for every guest. Scenario-only, never written to the quote.
  const [simGuests, setSimGuests] = useState(state.headcount);
  const [simTicketDollars, setSimTicketDollars] = useState(s.averageTicketCents / 100);

  // Mode 2 — price by accommodation. Kept as raw strings so typing is smooth; always clamped.
  // Independent from mode 1, and both live here so switching modes keeps every edit.
  const [tierPrices, setTierPrices] = useState<Record<string, string>>(initialPrices);
  const [tierSold, setTierSold] = useState<Record<string, string>>(initialSold);
  const [extraDinersInput, setExtraDinersInput] = useState("0");

  // Guest view preview — read-only selection of a sample room. Does not reserve, pay, or change
  // any simulator sold quantities or the saved quote.
  const [guestPreviewOpen, setGuestPreviewOpen] = useState(false);
  const [previewRoomId, setPreviewRoomId] = useState<string | null>(null);

  // ----- Mode 1 math (unchanged behavior) -----
  const simTicketCents = Math.round(clampDollars(simTicketDollars) * 100);
  const guests = clampCount(simGuests, 0, SANITY_CAP);

  const revenueCents = guests * simTicketCents;
  const processingFeeCents = Math.round((revenueCents * PROCESSING_FEE_PCT) / 100);
  // Base costs come from the saved quote. The scenario ticket price never alters these.
  const fixedCostsCents = s.venueNetCents + s.marketingCents + s.servicesCents;
  const variableCateringCents = s.cateringCents;
  const totalExpensesCents = fixedCostsCents + variableCateringCents + processingFeeCents;
  const profitCents = revenueCents - totalExpensesCents;
  const marginPct = revenueCents > 0 ? Math.round((profitCents / revenueCents) * 1000) / 10 : 0;

  const variablePerGuestCents = guests > 0 ? Math.round(variableCateringCents / guests) : 0;
  const contributionCents = simTicketCents - variablePerGuestCents;
  const breakEven =
    contributionCents > 0 ? Math.ceil(fixedCostsCents / contributionCents) : Infinity;

  // ----- Mode 2 math -----
  const soldMax = (t: SimTier) => (exclusive ? t.maxCount : SANITY_CAP);
  const soldCount = (t: SimTier) => clampCount(tierSold[t.id] ?? "0", 0, soldMax(t));
  const priceCents = (t: SimTier) => Math.round(clampDollars(tierPrices[t.id] ?? "0") * 100);
  const extraDiners = clampCount(extraDinersInput, 0, SANITY_CAP);

  const rows = SIM_TIERS.map((t) => ({
    id: t.id,
    priceCents: priceCents(t),
    sold: soldCount(t),
    perCabin: t.perCabin,
  }));
  const totalSold = rows.reduce((sum, r) => sum + r.sold, 0);

  const tier = tierScenario({
    rows,
    extraDiners,
    hosts: state.hosts,
    nights: s.nights,
    days: s.days,
    catererPlan: state.catererPlan,
    arrivalDate: state.arrivalDate,
    departureDate: state.departureDate,
    preferredCatererId: state.preferredCatererId,
    selectedExperiences: state.selectedExperiences,
    campusId: state.campusId,
    openingDiscountApplied: state.openingDiscountApplied,
    doubleOccupancy: state.doubleOccupancy,
  });

  function resetTierInputs() {
    setTierPrices(initialPrices());
    setTierSold(initialSold());
    setExtraDinersInput("0");
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl">Profitability Simulator</h1>
        <p className="text-sm text-muted-foreground">
          Experiment freely — this does not change your official retreat or saved quote.
        </p>
      </div>

      <SampleNote>
        Sample estimate based on your current saved venue, catering plan, dates and costs.
      </SampleNote>

      {/* Current saved estimate (read-only) */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base">Your current quote (read-only)</CardTitle>
          <CardDescription>
            {s.dateRange} · {s.nights} nights · {s.venue.campusName} · {s.catering.lines.length}{" "}
            meal services
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <Row label="Venue (net subtotal)" value={formatCents(s.venueNetCents)} />
          <Row label="Catering" value={formatCents(s.cateringCents)} />
          <Row
            label={
              s.unpricedExperienceCount > 0
                ? `Experiences (${s.unpricedExperienceCount} awaiting quote, excluded)`
                : "Experiences"
            }
            value={formatCents(s.servicesCents)}
          />
          <Row label="Marketing allowance" value={formatCents(s.marketingCents)} />
          <Row label="Planned paying guests" value={String(state.headcount)} />
          <Row label="Avg. sample ticket" value={formatCents(s.averageTicketCents)} />
          {s.hasUnpricedCatering && (
            <p className="text-xs text-accent sm:col-span-2 lg:col-span-3">
              Partial estimate — {s.catering.unpricedCount} meal service
              {s.catering.unpricedCount === 1 ? "" : "s"} not yet priced.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Scenario mode switch */}
      <div role="group" aria-label="Scenario mode" className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={mode === "same" ? "default" : "outline"}
          aria-pressed={mode === "same"}
          onClick={() => setMode("same")}
        >
          Same price for every guest
        </Button>
        <Button
          size="sm"
          variant={mode === "accommodation" ? "default" : "outline"}
          aria-pressed={mode === "accommodation"}
          onClick={() => setMode("accommodation")}
        >
          Price by accommodation
        </Button>
      </div>

      {mode === "same" ? (
        <>
          {/* Scenario inputs */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-base">Scenario inputs</CardTitle>
              <CardDescription>
                Adjust guest count and ticket price to model profitability. These values stay here
                and never alter your saved quote.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sim-guests">Paying guests (scenario)</Label>
                <Input
                  id="sim-guests"
                  type="number"
                  min={0}
                  max={SANITY_CAP}
                  value={simGuests}
                  onChange={(e) => setSimGuests(clampCount(e.target.value, 0, SANITY_CAP))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sim-ticket">Ticket price per guest (scenario)</Label>
                <Input
                  id="sim-ticket"
                  type="number"
                  min={0}
                  max={MAX_PRICE_DOLLARS}
                  step="0.01"
                  value={simTicketDollars}
                  onChange={(e) => setSimTicketDollars(clampDollars(e.target.value))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <Card className="bg-gradient-to-br from-forest to-[oklch(0.22_0.04_152)] text-cream">
            <CardContent className="grid gap-4 p-6 sm:grid-cols-4">
              <Metric label="Ticket revenue" value={formatCents(revenueCents)} />
              <Metric label="Total expenses" value={formatCents(totalExpensesCents)} />
              <Metric
                label="Projected profit"
                value={formatCents(profitCents)}
                highlight={profitCents >= 0}
              />
              <Metric label="Profit margin" value={`${marginPct}%`} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-base">Break-even</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {breakEven === Infinity ? (
                <p className="text-muted-foreground">
                  Break-even not calculable — the ticket price doesn&apos;t cover the variable cost
                  per guest.
                </p>
              ) : (
                <p>
                  Break-even at <span className="font-semibold">{breakEven}</span> paying guests at{" "}
                  {formatCents(simTicketCents)}/ticket.
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Assumes a uniform ticket price and sample catering as the variable cost. Actual
                results depend on enrollment and final costs.
              </p>
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          {/* Accommodation mix */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="font-display text-base">Price by accommodation</CardTitle>
                <Badge variant="outline">Planning mix · pending room inventory confirmation</Badge>
              </div>
              <CardDescription>
                Set a price and expected sold count for each accommodation option. Each sale counts
                as one guest. Cabins are priced per cabin and count as one included guest.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-1">
              {!exclusive && (
                <div className="mb-2 flex items-start gap-3 rounded-lg border border-accent/40 bg-accent/5 p-3 text-xs">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <p>
                    {state.campusId === "cabin" ? "Cabin Collection" : "Lodge"} room allocation is
                    not confirmed. Counts below are an example mix, not availability at this venue.
                  </p>
                </div>
              )}

              <div className="hidden grid-cols-[minmax(0,1fr)_120px_120px_120px] gap-2 border-b border-border pb-2 text-xs uppercase tracking-wide text-muted-foreground sm:grid">
                <span>Accommodation</span>
                <span>Scenario price</span>
                <span>Expected sold</span>
                <span className="text-right">Revenue</span>
              </div>

              {SIM_TIERS.map((t) => {
                const sold = soldCount(t);
                const max = soldMax(t);
                const cents = priceCents(t);
                return (
                  <div
                    key={t.id}
                    className="grid gap-2 border-b border-border py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_120px_120px_120px] sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-medium">{t.label}</p>
                      <p className="text-xs text-muted-foreground">
                        Suggested {formatCents(t.suggestedPriceCents)}
                        {t.perCabin ? " per cabin" : ""} ·{" "}
                        {exclusive
                          ? `sample catalog max ${t.maxCount}`
                          : "per-venue count pending confirmation"}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`sim-price-${t.id}`} className="text-xs sm:hidden">
                        Scenario price
                      </Label>
                      <Input
                        id={`sim-price-${t.id}`}
                        type="number"
                        min={0}
                        max={MAX_PRICE_DOLLARS}
                        step="1"
                        value={tierPrices[t.id] ?? "0"}
                        onChange={(e) =>
                          setTierPrices((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        onBlur={() =>
                          setTierPrices((prev) => ({
                            ...prev,
                            [t.id]: String(clampDollars(prev[t.id] ?? "0")),
                          }))
                        }
                        aria-label={`${t.label} scenario price`}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`sim-sold-${t.id}`} className="text-xs sm:hidden">
                        Expected sold
                      </Label>
                      <Input
                        id={`sim-sold-${t.id}`}
                        type="number"
                        min={0}
                        max={max}
                        step="1"
                        value={tierSold[t.id] ?? "0"}
                        onChange={(e) =>
                          setTierSold((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        onBlur={() =>
                          setTierSold((prev) => ({
                            ...prev,
                            [t.id]: String(clampCount(prev[t.id] ?? "0", 0, max)),
                          }))
                        }
                        aria-label={`${t.label} expected sold`}
                      />
                    </div>
                    <p className="text-sm font-medium sm:text-right">{formatCents(cents * sold)}</p>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-sm">
                <span className="text-muted-foreground">
                  Accommodations sold:{" "}
                  <span className="font-semibold text-foreground">{totalSold}</span>
                </span>
                <span className="font-semibold">
                  Ticket revenue {formatCents(tier.revenueCents)}
                </span>
              </div>

              <div className="grid gap-3 pt-3 sm:grid-cols-[minmax(0,1fr)_160px] sm:items-center">
                <div className="space-y-0.5">
                  <Label htmlFor="sim-extra-diners" className="text-sm">
                    Extra cabin occupants (optional)
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Catering and rooming only. No added ticket revenue, since each cabin is priced
                    once.
                  </p>
                </div>
                <Input
                  id="sim-extra-diners"
                  type="number"
                  min={0}
                  max={SANITY_CAP}
                  step="1"
                  value={extraDinersInput}
                  onChange={(e) => setExtraDinersInput(e.target.value)}
                  onBlur={() => setExtraDinersInput(String(extraDiners))}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3">
                <Button size="sm" variant="ghost" onClick={resetTierInputs}>
                  Reset accommodation inputs
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPreviewRoomId(null);
                    setGuestPreviewOpen(true);
                  }}
                >
                  <BedDouble className="mr-2 h-4 w-4" />
                  Preview guest room choices
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Guest view preview — sample selection only. No reservations, payment, or quote change. */}
          <Dialog open={guestPreviewOpen} onOpenChange={setGuestPreviewOpen}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-display">Guest view preview</DialogTitle>
                <DialogDescription>
                  This is how a guest would choose their room. Sample availability only — selecting
                  here does not reserve a room, take payment, or change your simulator quantities.
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-2 sm:grid-cols-2">
                {SIM_TIERS.map((t) => {
                  const selected = previewRoomId === t.id;
                  const unit = t.perCabin ? "per cabin" : "per guest";
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPreviewRoomId(t.id)}
                      aria-pressed={selected}
                      className={`flex items-start justify-between gap-2 rounded-lg border p-3 text-left transition-colors ${
                        selected ? "border-primary bg-primary/5" : "border-border hover:bg-accent/5"
                      }`}
                    >
                      <span className="space-y-0.5">
                        <span className="block text-sm font-medium">{t.label}</span>
                        <span className="block text-xs text-muted-foreground">
                          {formatCents(priceCents(t))} · {unit}
                        </span>
                      </span>
                      {selected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                    </button>
                  );
                })}
              </div>

              {previewRoomId && (
                <div className="rounded-lg border border-border bg-card p-3 text-sm">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Preview summary
                  </p>
                  {(() => {
                    const t = SIM_TIERS.find((x) => x.id === previewRoomId);
                    if (!t) return null;
                    return (
                      <p className="mt-1 font-medium">
                        {t.label} — {formatCents(priceCents(t))}{" "}
                        {t.perCabin ? "per cabin" : "per guest"}
                      </p>
                    );
                  })()}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => setGuestPreviewOpen(false)}>
                  Close preview
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {tier.overCapacity && (
            <div className="flex items-start gap-3 rounded-lg border border-burnt/40 bg-burnt/5 p-4 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burnt" />
              <p>
                {bedPlanningWarning(tier.overnight, state.campusId, state.doubleOccupancy)} Needs
                rooming review.
              </p>
            </div>
          )}

          {/* Results */}
          <Card className="bg-gradient-to-br from-forest to-[oklch(0.22_0.04_152)] text-cream">
            <CardContent className="grid gap-4 p-6 sm:grid-cols-4">
              <Metric label="Ticket revenue" value={formatCents(tier.revenueCents)} />
              <Metric label="Total expenses" value={formatCents(tier.totalExpensesCents)} />
              <Metric
                label="Projected profit"
                value={formatCents(tier.profitCents)}
                highlight={tier.profitCents >= 0}
              />
              <Metric label="Profit margin" value={`${tier.marginPct}%`} />
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="font-display text-base">Forecast guests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <Row label="Accommodations sold (ticketed guests)" value={String(totalSold)} />
                <Row label="Extra cabin occupants" value={String(extraDiners)} />
                <Row label="Host (catering and overnight only)" value={String(state.hosts)} />
                <Row label="Diners for catering" value={String(tier.diners)} />
                <Row
                  label="Overnight attendees"
                  value={`${tier.overnight} · planning capacity ${tier.planningCapacity}`}
                />
                <p className="pt-1 text-xs text-muted-foreground">
                  The host is counted once in catering and overnight, never in ticket revenue.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="font-display text-base">Expenses</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <Row
                  label="Venue (net subtotal from saved quote)"
                  value={formatCents(tier.venueNetCents)}
                />
                <Row label="Marketing allowance" value={formatCents(tier.marketingCents)} />
                <Row
                  label={`Catering · ${tier.diners} diners`}
                  value={formatCents(tier.cateringCents)}
                />
                <Row
                  label={`Experiences · ${tier.cateringGuests} guests${tier.unpricedExperienceCount > 0 ? ` · ${tier.unpricedExperienceCount} awaiting quote (excluded)` : ""}`}
                  value={formatCents(tier.servicesCents)}
                />
                <Row
                  label={`Processing (${PROCESSING_FEE_PCT}% of revenue)`}
                  value={formatCents(tier.processingFeeCents)}
                />
                <div className="border-t border-border pt-2">
                  <Row label="Total expenses" value={formatCents(tier.totalExpensesCents)} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Cleaning and turnover are to be confirmed and are not included.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span>
              Suggested prices are sample estimates. Final pricing is confirmed by Trembly Bald.
            </span>
          </div>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <Link to="/mock/budget">
            Budget &amp; Pricing
            <ArrowRight className="ml-2 h-3.5 w-3.5" />
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link to="/mock/host">
            Back to dashboard
            <ArrowRight className="ml-2 h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function Metric({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-cream/60">{label}</p>
      <p
        className={`font-display text-xl font-bold ${
          highlight === true ? "text-golden" : highlight === false ? "text-burnt" : "text-cream"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
