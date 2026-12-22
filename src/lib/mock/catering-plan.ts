// Caterer-driven catering plan breakdown. Pure, deterministic, integer-cent math.
// Each meal service on each retreat day is priced using the caterer assigned to that
// service (or the host's preferred caterer as fallback). Missing caterer rates =
// "Request a quote" — never assumed to be $0. Split from mock-calc.ts to keep that
// module focused. No database, CRM, payment, email, SMS, or account access.
import { addDaysStr, validateDates, MEAL_LABELS } from "./mock-calc";
import { catererById, catererRateFor, type CatererOption } from "./catalogs";
import type { MealType } from "./fixtures";

export interface CateringPlanMealLine {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  mealType: MealType;
  label: string;
  catererId: string | null;
  catererName: string | null;
  rateCents: number | null; // per cover; null = quote required
  covers: number;
  subtotalCents: number | null; // null = unpriced
  minimumApplied: boolean;
  unassigned: boolean; // no caterer at all for this service
}

export interface CateringPlanBreakdown {
  lines: CateringPlanMealLine[];
  mealSubtotalCents: number;
  staffingCents: number;
  deliveryCents: number;
  serviceFeeCents: number;
  totalCents: number;
  totalCovers: number;
  hasUnpriced: boolean;
  unpricedCount: number;
}

// Generates one line per actual meal service (date + meal type), driven by the retreat dates.
// Arrival day: light lunch + dinner. Middle days: breakfast + regular lunch + dinner.
// Departure day: breakfast + light lunch. Each service uses its assigned caterer's sample rate.
export function catererPlanBreakdown(
  plan: Record<string, string | null>,
  arrival: string,
  departure: string,
  diners: number,
  preferredCatererId?: string | null,
): CateringPlanBreakdown {
  const dur = validateDates(arrival, departure);
  if (!dur.valid || dur.days < 3) {
    return {
      lines: [],
      mealSubtotalCents: 0,
      staffingCents: 0,
      deliveryCents: 0,
      serviceFeeCents: 0,
      totalCents: 0,
      totalCovers: 0,
      hasUnpriced: false,
      unpricedCount: 0,
    };
  }
  const days = dur.days;
  const lines: CateringPlanMealLine[] = [];

  for (let i = 0; i < days; i++) {
    const dayNum = i + 1;
    const dateStr = addDaysStr(arrival, i);
    const isArrival = dayNum === 1;
    const isDeparture = dayNum === days;

    let meals: { type: MealType; label: string }[];
    if (isArrival) {
      meals = [
        { type: "light_lunch", label: "Light lunch (arrival)" },
        { type: "dinner", label: "Welcome dinner" },
      ];
    } else if (isDeparture) {
      meals = [
        { type: "breakfast", label: "Breakfast" },
        { type: "light_lunch", label: "Light lunch (departure)" },
      ];
    } else {
      meals = [
        { type: "breakfast", label: "Breakfast" },
        { type: "regular_lunch", label: "Regular lunch" },
        { type: "dinner", label: dayNum === days - 1 ? "Closing dinner" : "Dinner" },
      ];
    }

    for (const m of meals) {
      const key = `${dateStr}:${m.type}`;
      const assignedId = plan[key] ?? preferredCatererId ?? null;
      const caterer = assignedId ? catererById(assignedId) : undefined;
      const rate = caterer ? catererRateFor(caterer, m.type) : undefined;

      let rateCents: number | null = null;
      let subtotalCents: number | null = null;
      let minimumApplied = false;

      if (caterer && rate) {
        rateCents = rate.rate_cents;
        const perService = diners * rate.rate_cents;
        const min = rate.min_charge_cents ?? 0;
        subtotalCents = Math.max(perService, min);
        minimumApplied = min > perService;
      }

      lines.push({
        date: dateStr,
        dayNumber: dayNum,
        mealType: m.type,
        label: m.label,
        catererId: caterer?.id ?? null,
        catererName: caterer?.name ?? null,
        rateCents,
        covers: diners,
        subtotalCents,
        minimumApplied,
        unassigned: !caterer,
      });
    }
  }

  // Sum fees per caterer actually used (priced services only).
  const catererFees = new Map<string, { mealSubtotal: number; caterer: CatererOption }>();
  for (const line of lines) {
    if (line.catererId && line.subtotalCents !== null) {
      const existing = catererFees.get(line.catererId);
      if (existing) {
        existing.mealSubtotal += line.subtotalCents;
      } else {
        const c = catererById(line.catererId);
        if (c)
          catererFees.set(line.catererId, {
            mealSubtotal: line.subtotalCents,
            caterer: c,
          });
      }
    }
  }

  const mealSubtotalCents = lines.reduce((sum, l) => sum + (l.subtotalCents ?? 0), 0);
  let staffingCents = 0;
  let deliveryCents = 0;
  let serviceFeeCents = 0;
  for (const [, entry] of catererFees) {
    staffingCents += entry.caterer.staffing_charge_cents;
    deliveryCents += entry.caterer.delivery_charge_cents;
    serviceFeeCents += Math.round((entry.mealSubtotal * entry.caterer.service_fee_percent) / 100);
  }

  const totalCents = mealSubtotalCents + staffingCents + deliveryCents + serviceFeeCents;
  const totalCovers = lines.reduce((sum, l) => sum + l.covers, 0);
  const unpricedCount = lines.filter((l) => l.unassigned || l.subtotalCents === null).length;

  return {
    lines,
    mealSubtotalCents,
    staffingCents,
    deliveryCents,
    serviceFeeCents,
    totalCents,
    totalCovers,
    hasUnpriced: unpricedCount > 0,
    unpricedCount,
  };
}

export { MEAL_LABELS };
