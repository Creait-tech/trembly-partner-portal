import { useState, useMemo, useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { db, must, errorMessage, type RetreatPlan } from "@/lib/db";
import { EventPicker, useCurrentEvent } from "@/components/event-context";
import { servicesQuery, cateringPackagesQuery, accommodationCategoriesQuery } from "@/lib/queries";
import {
  calcNights,
  calcChargeableDays,
  calcVenueFee,
  calcMealQuantities,
  calcCateringCost,
  calcServicePrice,
  calcTotalCovers,
  formatCents,
  formatCentsRange,
  type CateringInput,
  type MealRate,
} from "@/lib/calculations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VENUE_OPTIONS, dollars, estimateVenue, type VenueOptionId } from "@/lib/rate-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Check,
  Plus,
  X,
  Minus,
  UtensilsCrossed,
  Sparkles,
  CalendarDays,
  Users,
  ArrowRight,
  Gift,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/build")({
  head: () => ({
    meta: [
      { title: "Build My Retreat — Trembly Bald" },
      {
        name: "description",
        content: "Design and customize your retreat with live financial calculations.",
      },
      { property: "og:title", content: "Build My Retreat — Trembly Bald" },
      {
        property: "og:description",
        content: "Design and customize your retreat with live financial calculations.",
      },
    ],
  }),
  component: BuildPage,
});

interface SelectedService {
  serviceId: string;
  name: string;
  pricingMethod: string;
  unitPriceCents: number | null;
  priceDisplay: string;
  participants?: number;
  sessions?: number;
  quantity?: number;
  estimatedCents: number;
  isUnpriced: boolean;
}

function BuildPage() {
  const { fullName } = useAuth();
  const { event, events, select } = useCurrentEvent();
  const qc = useQueryClient();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: cateringPackages } = useSuspenseQuery(cateringPackagesQuery);
  const { data: accomCats } = useSuspenseQuery(accommodationCategoriesQuery);

  // Step 1 state
  const [arrivalDate, setArrivalDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [payingGuests, setPayingGuests] = useState(20);
  const [hosts, setHosts] = useState(1);
  const [staff, setStaff] = useState(0);

  // Step 2 state — dining (mutually exclusive)
  const [diningPackageId, setDiningPackageId] = useState<string | null>(null);

  // Step 3 state — selected services
  const [selected, setSelected] = useState<SelectedService[]>([]);

  const nights = useMemo(
    () => (arrivalDate && departureDate ? calcNights(arrivalDate, departureDate) : 0),
    [arrivalDate, departureDate],
  );
  const chargeableDays = calcChargeableDays(nights);
  const diners = payingGuests + hosts + staff;

  // Venue: priced from the approved rate card (nightly rates, cleaning, taxes).
  const [venueOptionId, setVenueOptionId] = useState<VenueOptionId>("full_campus");
  const venue = useMemo(
    () => estimateVenue(venueOptionId, arrivalDate || null, departureDate || null, payingGuests + hosts + staff),
    [venueOptionId, arrivalDate, departureDate, payingGuests, hosts, staff],
  );

  // Catering
  const selectedCatering = cateringPackages?.find((c) => c.id === diningPackageId);
  const cateringResult = useMemo(() => {
    if (!selectedCatering || nights < 1) return null;
    const rates: MealRate[] = (selectedCatering.meal_rates ?? []).map((r: any) => ({
      mealType: r.meal_type,
      rateCents: Number(r.rate_cents),
      minChargeCents: r.min_charge_cents ? Number(r.min_charge_cents) : null,
    }));
    const input: CateringInput = { nights, diners, rates };
    return calcCateringCost(input);
  }, [selectedCatering, nights, diners]);

  // Services total
  const servicesTotal = selected.reduce((sum, s) => sum + s.estimatedCents, 0);
  const hasUnpriced = selected.some((s) => s.isUnpriced);

  // Grand total
  const venueCents = nights >= 2 && venue ? venue.totalCents : 0;
  const cateringCents = cateringResult?.totalCents ?? 0;
  const estimatedTotal = venueCents + cateringCents + servicesTotal;
  const costPerGuest = payingGuests > 0 ? Math.round(estimatedTotal / payingGuests) : 0;

  function toggleService(svc: any) {
    setSelected((prev) => {
      const exists = prev.find((s) => s.serviceId === svc.id);
      if (exists) return prev.filter((s) => s.serviceId !== svc.id);
      const result = calcServicePrice({
        pricingMethod: svc.pricing_method,
        unitPriceCents: svc.estimated_price_cents ? Number(svc.estimated_price_cents) : null,
        participants: payingGuests,
        sessions: 1,
        quantity: payingGuests,
        minChargeCents: svc.min_charge_cents ? Number(svc.min_charge_cents) : null,
      });
      return [
        ...prev,
        {
          serviceId: svc.id,
          name: svc.name,
          pricingMethod: svc.pricing_method,
          unitPriceCents: svc.estimated_price_cents ? Number(svc.estimated_price_cents) : null,
          priceDisplay: svc.price_display,
          participants: payingGuests,
          sessions: 1,
          quantity: payingGuests,
          estimatedCents: result.costCents,
          isUnpriced: result.isUnpriced,
        },
      ];
    });
  }

  function updateServiceQty(
    serviceId: string,
    field: "participants" | "sessions" | "quantity",
    value: number,
  ) {
    setSelected((prev) =>
      prev.map((s) => {
        if (s.serviceId !== serviceId) return s;
        const updated = { ...s, [field]: value };
        const result = calcServicePrice({
          pricingMethod: updated.pricingMethod,
          unitPriceCents: updated.unitPriceCents,
          participants: updated.participants,
          sessions: updated.sessions,
          quantity: updated.quantity,
        });
        return { ...updated, estimatedCents: result.costCents, isUnpriced: result.isUnpriced };
      }),
    );
  }

  // Open the booked retreat with whatever was saved last.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!event || !services || loadedFor.current === event.id) return;
    loadedFor.current = event.id;
    const plan = event.plan;
    setArrivalDate(plan?.arrival || event.arrival_date || "");
    setDepartureDate(plan?.departure || event.departure_date || "");
    setPayingGuests(event.paying_guest_count || 20);
    setHosts(event.host_count);
    setStaff(event.staff_count);
    setVenueOptionId(event.venue_option as VenueOptionId);
    setDiningPackageId(plan?.diningPackageId ?? null);
    setSelected(
      (plan?.services ?? []).flatMap((line) => {
        const svc = services.find((x) => x.id === line.serviceId);
        if (!svc) return [];
        const unitPriceCents = svc.estimated_price_cents ? Number(svc.estimated_price_cents) : null;
        const result = calcServicePrice({
          pricingMethod: svc.pricing_method,
          unitPriceCents,
          participants: line.participants,
          sessions: line.sessions,
          quantity: line.quantity,
        });
        return [
          {
            ...line,
            name: svc.name,
            pricingMethod: svc.pricing_method,
            unitPriceCents,
            priceDisplay: svc.price_display ?? "",
            estimatedCents: result.costCents,
            isUnpriced: result.isUnpriced,
          },
        ];
      }),
    );
  }, [event, services]);

  function planSummary(): string {
    const lines = [
      `Retreat plan for ${event?.name ?? "my retreat"}`,
      `Dates: ${arrivalDate} to ${departureDate} (${nights} nights)`,
      `Venue: ${venue?.option.name ?? "not chosen"}`,
      `People: ${payingGuests} paying guests, ${hosts} hosts, ${staff} staff`,
      `Dining: ${selectedCatering?.name ?? "not chosen"}`,
      ...selected.map((s) => `Add: ${s.name} (${s.isUnpriced ? "needs a quote" : formatCents(s.estimatedCents)})`),
      `Estimated total: ${formatCents(estimatedTotal)}${hasUnpriced ? ", plus items that need a quote" : ""}`,
    ];
    return lines.join("\n").slice(0, 4000);
  }

  const savePlan = useMutation({
    mutationFn: async (send: boolean) => {
      if (!event) throw new Error("No retreat to save to yet.");
      const now = new Date().toISOString();
      const previous = event.plan?.sentAt;
      const plan: RetreatPlan = {
        arrival: arrivalDate,
        departure: departureDate,
        diningPackageId,
        services: selected.map(({ serviceId, participants, sessions, quantity }) => ({
          serviceId,
          ...(participants === undefined ? {} : { participants }),
          ...(sessions === undefined ? {} : { sessions }),
          ...(quantity === undefined ? {} : { quantity }),
        })),
        savedAt: now,
        ...(previous ? { sentAt: previous } : {}),
      };
      const store = (p: RetreatPlan) =>
        must(
          db
            .from("retreat_events")
            .update({
              paying_guest_count: payingGuests,
              host_count: hosts,
              staff_count: staff,
              venue_option: venueOptionId,
              plan: p,
            })
            .eq("id", event.id)
            .select("id")
            .single(),
        );
      await store(plan);
      if (send) {
        await must(
          db
            .from("portal_messages")
            .insert({ event_id: event.id, body: planSummary(), sender_name: fullName })
            .select("id"),
        );
        await store({ ...plan, sentAt: now });
      }
    },
    onSuccess: (_, send) => {
      toast.success(send ? "Sent to the Trembly Bald team. Their reply will be under Messages." : "Plan saved.");
      void qc.invalidateQueries({ queryKey: ["my-events"] });
      void qc.invalidateQueries({ queryKey: ["events"] });
      void qc.invalidateQueries({ queryKey: ["messages"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const diningServices = services?.filter((s) => s.category?.name === "Dining") ?? [];
  const activityServices =
    services?.filter(
      (s) =>
        s.category?.name !== "Dining" &&
        s.category?.name !== "Transportation" &&
        s.category?.name !== "Hospitality Upgrades",
    ) ?? [];
  const transportServices = services?.filter((s) => s.category?.name === "Transportation") ?? [];
  const hospitalityServices =
    services?.filter((s) => s.category?.name === "Hospitality Upgrades") ?? [];
  const standardGift = hospitalityServices?.find((s) => s.name === "Standard Welcome Gift") ?? null;
  const otherHospitality =
    hospitalityServices?.filter((s) => s.name !== "Standard Welcome Gift") ?? [];
  const standardGiftQty = payingGuests + hosts;

  const minDurationMet = nights >= 2;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <h1 className="font-display text-3xl">Build My Retreat</h1>
        <p className="mt-1 text-muted-foreground">
          Customize your retreat experience. Your financial summary updates live.
        </p>
        <div className="mt-2">
          <EventPicker events={events} event={event} onSelect={select} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* Step 1 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  1
                </div>
                <div>
                  <CardTitle className="font-display text-xl">Retreat Duration & Guests</CardTitle>
                  <CardDescription>Select your dates and expected attendance.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="arrival">Arrival date</Label>
                  <Input
                    id="arrival"
                    type="date"
                    value={arrivalDate}
                    onChange={(e) => setArrivalDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="departure">Departure date</Label>
                  <Input
                    id="departure"
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="venue-option">Venue option</Label>
                <Select value={venueOptionId} onValueChange={(v) => setVenueOptionId(v as VenueOptionId)}>
                  <SelectTrigger id="venue-option">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VENUE_OPTIONS.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name} · {dollars(o.weeknightCents)} Sun to Thu, {dollars(o.weekendCents)} Fri and Sat
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {nights > 0 && (
                <div className="flex flex-wrap gap-3 text-sm">
                  <Badge variant="secondary">{nights} nights</Badge>
                  {venue && venue.weekendNights > 0 && (
                    <Badge variant="secondary">{venue.weekendNights} at the Friday and Saturday rate</Badge>
                  )}
                  {!minDurationMet && (
                    <Badge variant="outline" className="border-burnt text-burnt">
                      Minimum 2 nights required
                    </Badge>
                  )}
                </div>
              )}
              <Separator />
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="guests">Paying guests</Label>
                  <Input
                    id="guests"
                    type="number"
                    min={0}
                    value={payingGuests}
                    onChange={(e) => setPayingGuests(Math.max(0, Number(e.target.value)))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hosts">Hosts</Label>
                  <Input
                    id="hosts"
                    type="number"
                    min={0}
                    value={hosts}
                    onChange={(e) => setHosts(Math.max(0, Number(e.target.value)))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="staff">Staff</Label>
                  <Input
                    id="staff"
                    type="number"
                    min={0}
                    value={staff}
                    onChange={(e) => setStaff(Math.max(0, Number(e.target.value)))}
                  />
                </div>
              </div>
              <div className="rounded-lg bg-muted p-3 text-sm">
                <span className="text-muted-foreground">Total diners: </span>
                <span className="font-semibold">{diners}</span>
                {nights > 0 && (
                  <>
                    <span className="text-muted-foreground"> · Meal services: </span>
                    <span className="font-semibold">
                      {calcMealQuantities(nights).totalServices}
                    </span>
                    <span className="text-muted-foreground"> · Total covers: </span>
                    <span className="font-semibold">{calcTotalCovers(nights, diners)}</span>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 2 — Dining */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  2
                </div>
                <div>
                  <CardTitle className="font-display text-xl">Dining Experience</CardTitle>
                  <CardDescription>
                    Choose one dining package. Switching replaces, not adds.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {cateringPackages?.map((cp) => {
                  const isSelected = diningPackageId === cp.id;
                  return (
                    <button
                      key={cp.id}
                      onClick={() => setDiningPackageId(isSelected ? null : cp.id)}
                      className={cn(
                        "flex flex-col items-start gap-2 rounded-xl border-2 p-4 text-left transition-all",
                        isSelected
                          ? "border-accent bg-accent/5 shadow-sm"
                          : "border-border hover:border-accent/40",
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <UtensilsCrossed className="h-5 w-5 text-accent" />
                        {isSelected && <Check className="h-5 w-5 text-accent" />}
                      </div>
                      <span className="font-display font-semibold">{cp.name}</span>
                      {cp.description && (
                        <span className="text-xs text-muted-foreground">{cp.description}</span>
                      )}
                      {isSelected && nights > 0 && cateringResult && (
                        <Badge variant="secondary" className="mt-1">
                          {formatCents(cateringResult.totalCents)}
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Step 3 — Activities */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  3
                </div>
                <div>
                  <CardTitle className="font-display text-xl">Activities & Experiences</CardTitle>
                  <CardDescription>
                    Add experiences from the central service catalog.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {activityServices?.map((svc) => {
                const isSel = selected.some((s) => s.serviceId === svc.id);
                const sel = selected.find((s) => s.serviceId === svc.id);
                return (
                  <div
                    key={svc.id}
                    className={cn(
                      "rounded-xl border-2 p-4 transition-all",
                      isSel ? "border-accent bg-accent/5" : "border-border",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{svc.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {svc.category?.name}
                          </Badge>
                        </div>
                        {svc.public_description && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {svc.public_description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                          <span>Pricing: {svc.pricing_method.replace(/_/g, " ")}</span>
                          {svc.estimated_price_cents && (
                            <span>· Est. {formatCents(Number(svc.estimated_price_cents))}</span>
                          )}
                          {svc.session_duration_minutes && (
                            <span>· {svc.session_duration_minutes} min</span>
                          )}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={isSel ? "default" : "outline"}
                        onClick={() => toggleService(svc)}
                      >
                        {isSel ? (
                          <>
                            <X className="mr-1 h-3.5 w-3.5" />
                            Remove
                          </>
                        ) : (
                          <>
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Add
                          </>
                        )}
                      </Button>
                    </div>
                    {isSel && sel && (
                      <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3">
                        {(sel.pricingMethod === "per_person" ||
                          sel.pricingMethod === "per_session") && (
                          <div className="flex items-center gap-2">
                            <Label className="text-xs">Participants</Label>
                            <Input
                              type="number"
                              min={0}
                              value={sel.participants ?? 0}
                              onChange={(e) =>
                                updateServiceQty(
                                  sel.serviceId,
                                  "participants",
                                  Math.max(0, Number(e.target.value)),
                                )
                              }
                              className="w-20"
                            />
                          </div>
                        )}
                        {sel.pricingMethod === "per_session" && (
                          <div className="flex items-center gap-2">
                            <Label className="text-xs">Sessions</Label>
                            <Input
                              type="number"
                              min={1}
                              value={sel.sessions ?? 1}
                              onChange={(e) =>
                                updateServiceQty(
                                  sel.serviceId,
                                  "sessions",
                                  Math.max(1, Number(e.target.value)),
                                )
                              }
                              className="w-20"
                            />
                          </div>
                        )}
                        <div className="ml-auto text-sm font-semibold">
                          {sel.isUnpriced ? (
                            <Badge variant="outline" className="border-burnt text-burnt">
                              Quote required
                            </Badge>
                          ) : (
                            formatCents(sel.estimatedCents)
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Step 4 — Hospitality Details */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  4
                </div>
                <div>
                  <CardTitle className="font-display text-xl">Hospitality Details</CardTitle>
                  <CardDescription>
                    The standard welcome gift is included with every retreat. Optional upgrades are
                    priced separately.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {standardGift && (
                <div className="flex items-start justify-between gap-3 rounded-xl border-2 border-moss/40 bg-moss/5 p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss/15">
                      <Gift className="h-4 w-4 text-moss" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{standardGift.name}</span>
                        <Badge variant="outline" className="border-moss/40 text-moss">
                          Included in base
                        </Badge>
                      </div>
                      {standardGift.public_description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {standardGift.public_description}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {standardGiftQty} guest{standardGiftQty === 1 ? "" : "s"} · no extra charge
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-muted-foreground">Included</span>
                </div>
              )}

              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">
                  Optional hospitality upgrades
                </p>
                {otherHospitality?.map((svc) => {
                  const isSel = selected.some((s) => s.serviceId === svc.id);
                  const sel = selected.find((s) => s.serviceId === svc.id);
                  return (
                    <div
                      key={svc.id}
                      className={cn(
                        "rounded-xl border-2 p-4 transition-all",
                        isSel ? "border-accent bg-accent/5" : "border-border",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{svc.name}</span>
                            <Badge variant="outline" className="text-xs">
                              {svc.category?.name}
                            </Badge>
                          </div>
                          {svc.public_description && (
                            <p className="mt-1 text-sm text-muted-foreground">
                              {svc.public_description}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                            <span>Pricing: {svc.pricing_method.replace(/_/g, " ")}</span>
                            {svc.estimated_price_cents && (
                              <span>· Est. {formatCents(Number(svc.estimated_price_cents))}</span>
                            )}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant={isSel ? "default" : "outline"}
                          onClick={() => toggleService(svc)}
                        >
                          {isSel ? (
                            <>
                              <X className="mr-1 h-3.5 w-3.5" />
                              Remove
                            </>
                          ) : (
                            <>
                              <Plus className="mr-1 h-3.5 w-3.5" />
                              Add
                            </>
                          )}
                        </Button>
                      </div>
                      {isSel && sel && (
                        <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3">
                          {(sel.pricingMethod === "per_person" ||
                            sel.pricingMethod === "per_item") && (
                            <div className="flex items-center gap-2">
                              <Label className="text-xs">Quantity</Label>
                              <Input
                                type="number"
                                min={0}
                                value={sel.quantity ?? 0}
                                onChange={(e) =>
                                  updateServiceQty(
                                    sel.serviceId,
                                    "quantity",
                                    Math.max(0, Number(e.target.value)),
                                  )
                                }
                                className="w-20"
                              />
                            </div>
                          )}
                          <div className="ml-auto text-sm font-semibold">
                            {sel.isUnpriced ? (
                              <Badge variant="outline" className="border-burnt text-burnt">
                                Quote required
                              </Badge>
                            ) : (
                              formatCents(sel.estimatedCents)
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Step 5 — Review */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">Review Your Retreat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {event ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Save as often as you like. Sending puts this plan in your Messages with the
                    Trembly Bald team, who confirm dates and prices.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" disabled={savePlan.isPending} onClick={() => savePlan.mutate(false)}>
                      Save plan
                    </Button>
                    <Button disabled={savePlan.isPending || nights < 2} onClick={() => savePlan.mutate(true)}>
                      Send to the team
                    </Button>
                  </div>
                  {event.plan?.sentAt && (
                    <p className="text-xs text-muted-foreground">
                      Last sent {new Date(event.plan.sentAt).toLocaleString()}.{" "}
                      <Link to="/messages" className="underline">Open messages</Link>
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  You can try out a plan here. Saving turns on once your booking is confirmed and the
                  Trembly Bald team opens your retreat.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live financial summary — sticky */}
        <div className="lg:sticky lg:top-8 lg:self-start">
          <Card className="bg-gradient-to-br from-card to-muted/30">
            <CardHeader className="pb-3">
              <CardTitle className="font-display text-lg">Financial Summary</CardTitle>
              <CardDescription className="text-xs">
                Live estimate · updates as you build
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <SummaryRow
                label={venue ? venue.option.name : "Venue"}
                value={nights >= 2 ? formatCents(venueCents) : "—"}
                sub={venue && nights > 0 ? `${nights} nights, with cleaning and taxes` : undefined}
              />
              <SummaryRow
                label="Dining"
                value={cateringCents > 0 ? formatCents(cateringCents) : "Not selected"}
                sub={cateringResult ? `${cateringResult.totalCovers} covers` : undefined}
              />
              <SummaryRow
                label="Activities & experiences"
                value={servicesTotal > 0 ? formatCents(servicesTotal) : "—"}
              />
              {hasUnpriced && (
                <div className="rounded bg-burnt/10 p-2 text-xs text-burnt">
                  Some services require a quote — not included in total.
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Estimated total</span>
                <span className="font-display text-lg">{formatCents(estimatedTotal)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Cost per paying guest</span>
                <span>{payingGuests > 0 ? formatCents(costPerGuest) : "—"}</span>
              </div>
              <Separator />
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>• Estimated amounts are planning allowances, not confirmed prices.</p>
                <p>• Signed contracts take precedence over estimates.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string | undefined;
}) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <span className="text-muted-foreground">{label}</span>
        {sub ? <p className="text-xs text-muted-foreground/70">{sub}</p> : null}
      </div>
      <span className="font-medium">{value}</span>
    </div>
  );
}
