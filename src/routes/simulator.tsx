import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accommodationCategoriesQuery } from "@/lib/queries";
import { calcProfitability, calcBreakEvenGuests, formatCents } from "@/lib/calculations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, Target, Plus, Save, GitCompare } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/simulator")({
  head: () => ({
    meta: [
      { title: "Profitability Simulator — Trembly Bald" },
      {
        name: "description",
        content:
          "Experiment with ticket prices, attendance, and costs to model retreat profitability.",
      },
      { property: "og:title", content: "Profitability Simulator — Trembly Bald" },
      {
        property: "og:description",
        content:
          "Experiment with ticket prices, attendance, and costs to model retreat profitability.",
      },
    ],
  }),
  component: SimulatorPage,
});

interface Tier {
  name: string;
  positions: number;
  priceCents: number;
  sold: number;
}

function SimulatorPage() {
  const { data: accomCats } = useSuspenseQuery(accommodationCategoriesQuery);

  const [tiers, setTiers] = useState<Tier[]>(() =>
    (accomCats ?? []).map((c) => ({
      name: c.name,
      positions: c.standard_positions,
      priceCents: Number(c.suggested_price_cents),
      sold: 0,
    })),
  );

  const [fixedCosts, setFixedCosts] = useState(1600000); // $16,000 default
  const [variablePerGuest, setVariablePerGuest] = useState(28000); // $280/guest
  const [processingFeePct, setProcessingFeePct] = useState(3);
  const [mode, setMode] = useState<"explore" | "target">("explore");
  const [desiredProfit, setDesiredProfit] = useState(5000000);
  const [scenarios, setScenarios] = useState<{ name: string; profit: number; revenue: number }[]>(
    [],
  );

  const totalSold = tiers.reduce((s, t) => s + t.sold, 0);
  const grossRevenue = tiers.reduce((s, t) => s + t.priceCents * t.sold, 0);
  const variableCosts = variablePerGuest * totalSold;

  const result = useMemo(
    () =>
      calcProfitability({
        grossRevenueCents: grossRevenue,
        fixedCostsCents: fixedCosts,
        variableCostsCents: variableCosts,
        processingFeePercent: processingFeePct,
      }),
    [grossRevenue, fixedCosts, variableCosts, processingFeePct],
  );

  const netTicketPerGuest = totalSold > 0 ? Math.round(grossRevenue / totalSold) : 0;
  const breakEven =
    netTicketPerGuest > variablePerGuest
      ? calcBreakEvenGuests(fixedCosts, netTicketPerGuest, variablePerGuest)
      : Infinity;
  const totalCapacity = tiers.reduce((s, t) => s + t.positions, 0);
  const breakEvenExceedsCapacity = breakEven > totalCapacity;

  function updateTier(i: number, field: keyof Tier, value: number) {
    setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: value } : t)));
  }

  function saveScenario() {
    setScenarios((prev) => [
      ...prev,
      { name: `Scenario ${prev.length + 1}`, profit: result.profit, revenue: grossRevenue },
    ]);
    toast.success("Scenario saved");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl">Profitability Simulator</h1>
        <p className="mt-1 text-muted-foreground">
          Experiment freely — this does not change your official retreat.
        </p>
      </div>

      <Tabs value={mode} onValueChange={(v) => setMode(v as "explore" | "target")}>
        <TabsList>
          <TabsTrigger value="explore">
            <TrendingUp className="mr-2 h-4 w-4" />
            Explore at ticket prices
          </TabsTrigger>
          <TabsTrigger value="target">
            <Target className="mr-2 h-4 w-4" />
            Build from desired profit
          </TabsTrigger>
        </TabsList>

        <TabsContent value="explore" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg">Accommodation Tiers</CardTitle>
                <CardDescription>Adjust prices and expected sales per category.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {tiers.map((t, i) => (
                  <div key={i} className="grid grid-cols-[1fr_90px_90px] items-end gap-2">
                    <div>
                      <Label className="text-xs">
                        {t.name} ({t.positions} max)
                      </Label>
                    </div>
                    <div>
                      <Label className="text-xs">Price</Label>
                      <Input
                        type="number"
                        value={t.priceCents / 100}
                        onChange={(e) =>
                          updateTier(i, "priceCents", Math.max(0, Number(e.target.value)) * 100)
                        }
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Sold</Label>
                      <Input
                        type="number"
                        min={0}
                        max={t.positions}
                        value={t.sold}
                        onChange={(e) =>
                          updateTier(
                            i,
                            "sold",
                            Math.min(t.positions, Math.max(0, Number(e.target.value))),
                          )
                        }
                      />
                    </div>
                  </div>
                ))}
                <div className="flex justify-between pt-2 text-sm">
                  <span className="text-muted-foreground">Total sold / capacity</span>
                  <span className="font-semibold">
                    {totalSold} / {totalCapacity}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg">Costs & Fees</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Fixed costs (venue, flat fees)</Label>
                  <Input
                    type="number"
                    value={fixedCosts / 100}
                    onChange={(e) => setFixedCosts(Math.max(0, Number(e.target.value)) * 100)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Variable cost per guest (catering, gifts)</Label>
                  <Input
                    type="number"
                    value={variablePerGuest / 100}
                    onChange={(e) => setVariablePerGuest(Math.max(0, Number(e.target.value)) * 100)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Processing fee %</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={processingFeePct}
                    onChange={(e) => setProcessingFeePct(Math.max(0, Number(e.target.value)))}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results */}
          <Card className="bg-gradient-to-br from-forest to-[oklch(0.22_0.04_152)] text-cream">
            <CardContent className="grid gap-4 p-6 sm:grid-cols-4">
              <Metric label="Gross Revenue" value={formatCents(grossRevenue)} />
              <Metric label="Total Expenses" value={formatCents(result.totalExpenses)} />
              <Metric
                label="Projected Profit"
                value={formatCents(result.profit)}
                highlight={result.profit >= 0}
              />
              <Metric label="Profit Margin" value={`${result.margin.toFixed(1)}%`} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Break-Even Analysis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {breakEven === Infinity ? (
                <p className="text-sm text-muted-foreground">
                  Break-even not calculable — ticket revenue doesn't cover variable costs per guest.
                </p>
              ) : breakEvenExceedsCapacity ? (
                <div className="rounded-lg bg-burnt/10 p-3 text-sm text-burnt">
                  Break-even requires {breakEven} guests, which exceeds your verified capacity of{" "}
                  {totalCapacity}. This configuration is not achievable at current prices.
                </div>
              ) : (
                <p className="text-sm">
                  Break-even at <span className="font-semibold">{breakEven}</span> paying guests
                  (capacity: {totalCapacity}).
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Assumes uniform average ticket price of {formatCents(netTicketPerGuest)} per guest.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="target" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Target Profit Mode</CardTitle>
              <CardDescription>
                Enter your desired profit and expected attendance to see required revenue.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Desired profit</Label>
                  <Input
                    type="number"
                    value={desiredProfit / 100}
                    onChange={(e) => setDesiredProfit(Math.max(0, Number(e.target.value)) * 100)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Expected paying guests</Label>
                  <Input type="number" min={0} value={totalSold} readOnly />
                </div>
              </div>
              <Separator />
              {totalSold > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Required average ticket price per guest:
                  </p>
                  <p className="font-display text-3xl font-bold text-primary">
                    {formatCents(
                      Math.round(
                        (fixedCosts + variableCosts + desiredProfit) /
                          (totalSold * (1 - processingFeePct / 100)),
                      ),
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    This is a planning estimate. Actual results depend on enrollment and final
                    costs.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-burnt">
                  Set expected ticket sales in the Explore tab first.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Scenario management */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-display text-lg">Saved Scenarios</CardTitle>
          <Button size="sm" onClick={saveScenario} variant="outline">
            <Save className="mr-2 h-4 w-4" />
            Save current
          </Button>
        </CardHeader>
        <CardContent>
          {scenarios.length > 0 ? (
            <div className="space-y-2">
              {scenarios.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <span className="font-medium">{s.name}</span>
                  <div className="flex gap-4 text-sm">
                    <span className="text-muted-foreground">Revenue: {formatCents(s.revenue)}</span>
                    <span
                      className={
                        s.profit >= 0 ? "text-moss font-semibold" : "text-burnt font-semibold"
                      }
                    >
                      Profit: {formatCents(s.profit)}
                    </span>
                  </div>
                </div>
              ))}
              <Button size="sm" variant="ghost">
                <GitCompare className="mr-2 h-4 w-4" />
                Compare scenarios
              </Button>
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No scenarios saved yet. Adjust your assumptions and save to compare.
            </p>
          )}
        </CardContent>
      </Card>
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
        className={`font-display text-xl font-bold ${highlight === true ? "text-golden" : highlight === false ? "text-burnt" : "text-cream"}`}
      >
        {value}
      </p>
    </div>
  );
}
