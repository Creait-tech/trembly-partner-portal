import { createFileRoute } from "@tanstack/react-router";
import { AdminChrome } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useMock } from "@/lib/mock/mock-context";
import { CAMPUS_OPTIONS, RETREAT, TASKS, type TaskStatus } from "@/lib/mock/fixtures";
import { CATERERS, catererRateFor } from "@/lib/mock/catalogs";
import { MEAL_LABELS, summarize } from "@/lib/mock/mock-calc";
import { formatCents } from "@/lib/calculations";

export const Route = createFileRoute("/mock/admin")({
  head: () => ({
    meta: [
      { title: "Control Center — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Fixture view of the admin Control Center for a fictional retreat.",
      },
      { property: "og:title", content: "Control Center — The Reset Retreat" },
      { property: "og:description", content: "Fixture view of the admin Control Center." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockAdminPage,
});

function MockAdminPage() {
  return (
    <AdminChrome>
      <AdminContent />
    </AdminChrome>
  );
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  waiting: "Waiting",
  blocked: "Blocked",
  done: "Done",
};

function AdminContent() {
  const { state, setTaskStatus, setOpeningDiscountApplied, setCampusId, setDoubleOccupancy } =
    useMock();
  const s = summarize(state);
  const v = s.venue;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">{RETREAT.name}</h1>
        <p className="text-sm text-muted-foreground">
          {RETREAT.packageName} · {s.dateRange} · host {RETREAT.host} · {RETREAT.coordinator}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Paying guests" value={String(state.headcount)} />
        <Stat label="Diners (incl. host)" value={String(s.diners)} />
        <Stat label="Venue net subtotal" value={formatCents(s.venueNetCents)} />
        <Stat label="Estimated profit" value={formatCents(s.profitCents)} />
      </div>

      {/* Venue option + Opening Retreat Host Discount control */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Venue option & opening discount</CardTitle>
          <CardDescription>
            Venue billed per day. Staff control the Opening Retreat Host Discount; the host can see
            it but cannot change or approve it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">{v.campusName}</p>
              <p className="text-xs text-muted-foreground">
                {v.days} days × {formatCents(v.standardDailyRateCents)}/day ={" "}
                {formatCents(v.grossCents)}
              </p>
            </div>
            <div
              role="group"
              aria-label="Sample quote venue option"
              className="flex shrink-0 flex-wrap gap-1"
            >
              {CAMPUS_OPTIONS.map((c) => (
                <Button
                  key={c.id}
                  size="sm"
                  variant={state.campusId === c.id ? "default" : "outline"}
                  aria-pressed={state.campusId === c.id}
                  onClick={() => setCampusId(c.id)}
                >
                  {c.shortName}
                </Button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
            <p>
              {s.overnightHeadcount} overnight attendees · {state.headcount} guests + {state.hosts}{" "}
              host · {s.planningCapacity} estimated rooming capacity (
              {state.doubleOccupancy ? "double occupancy" : "single occupancy"}, {s.bedCount} beds)
            </p>
            {s.overPlanningCapacity && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-burnt/40 bg-burnt/5 p-2">
                <Badge variant="outline">Needs rooming review</Badge>
                <span>
                  {s.overnightHeadcount} overnight attendees is above the {s.planningCapacity}{" "}
                  estimated rooming capacity for {v.campusName}. Rooming subject to Trembly Bald
                  confirmation.
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div className="space-y-0.5">
              <Label htmlFor="double-occupancy" className="text-sm font-medium">
                Double occupancy
              </Label>
              <p className="text-xs text-muted-foreground">
                Planning only: on means up to two people per physical bed. Off (default) is one
                person per bed. Shared with Mock Host Budget.
              </p>
            </div>
            <Switch
              id="double-occupancy"
              aria-label="Double occupancy"
              checked={state.doubleOccupancy}
              onCheckedChange={(checked) => setDoubleOccupancy(checked)}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div className="space-y-0.5">
              <Label htmlFor="opening-discount" className="text-sm font-medium">
                {v.openingDiscountLabel}
              </Label>
              <p className="text-xs text-muted-foreground">
                Applies to the sample quote on any venue option. On by default; saves{" "}
                {formatCents(v.openingDiscountPerDayCents)}/day on {v.campusName} (
                {formatCents(v.standardDailyRateCents)} × {v.openingDiscountPercent}%). Holds until
                reset or changed by staff.
              </p>
            </div>
            <Switch
              id="opening-discount"
              checked={v.openingDiscountApplied}
              onCheckedChange={(checked) => setOpeningDiscountApplied(checked)}
            />
          </div>
          {v.openingDiscountApplied ? (
            <>
              <div className="flex justify-between text-primary">
                <span>{v.openingDiscountLabel}</span>
                <span>−{formatCents(v.openingDiscountPerDayCents)} / day</span>
              </div>
              <div className="flex justify-between text-xs text-primary/80">
                <span>Total discount ({v.days} days)</span>
                <span>−{formatCents(v.openingDiscountCents)}</span>
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">
              Discount off: this quote is billed at the standard rate.
            </p>
          )}
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <span>Effective rate · {formatCents(v.effectiveDailyRateCents)}/day</span>
            <span>{formatCents(v.netSubtotalCents)}</span>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Cleaning & turnover</span>
            <span className="italic">To be confirmed</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Task status (sample only)</CardTitle>
            <CardDescription>
              Toggle any task to Done and back. Reset demo restores every status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {TASKS.map((t) => {
                const status = state.taskStatuses[t.id] ?? t.seedStatus;
                const isDone = status === "done";
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">{t.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.stage} · {t.responsible}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant="outline">{STATUS_LABEL[status]}</Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setTaskStatus(t.id, isDone ? t.seedStatus : "done")}
                      >
                        {isDone ? "Reopen" : "Mark done"}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Catering rate card (sample)</CardTitle>
            <CardDescription>
              {s.catering.totalCovers} covers · estimated total {formatCents(s.cateringCents)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {CATERERS.map((c) => {
              const selected = state.preferredCatererId === c.id;
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{c.name}</span>
                    {selected && <Badge>Host selected</Badge>}
                  </div>
                  <ul className="text-xs text-muted-foreground">
                    {(["breakfast", "regular_lunch", "light_lunch", "dinner"] as const).map(
                      (mt) => {
                        const rate = catererRateFor(c, mt);
                        return (
                          <li key={mt} className="flex justify-between">
                            <span>{MEAL_LABELS[mt]}</span>
                            <span>
                              {rate ? `${formatCents(rate.rate_cents)} / cover` : "Quote required"}
                            </span>
                          </li>
                        );
                      },
                    )}
                  </ul>
                </div>
              );
            })}
            <p className="text-xs text-muted-foreground">
              Every rate here is a sample estimate, not a supplier price.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="font-display text-xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
