// Staff Preview calculation layer. Pure, deterministic, integer-cent math.
// Mirrors the portal's documented rules:
//   chargeable days = nights + 1
//   meal services   = 3N + 1 (N breakfasts, N-1 regular lunches, 2 light lunches, N dinners)
//   covers          = diners × services, diners = guests + hosts + staff
//   minimum charges apply per meal service
// Venue rates are billed PER DAY, never per night.
// Browser-only, in-memory. No reads or writes anywhere.
import {
  CAMPUS_OPTIONS,
  CATERING_PACKAGES,
  campusOption,
  DAILY_VENUE_RATE_CENTS,
  DAY_END_MIN,
  DAY_START_MIN,
  MARKETING_SAMPLE_CENTS,
  OPENING_DISCOUNT_PERCENT,
  PROCESSING_FEE_PCT,
  ROOMING,
  SIM_TIERS,
  TIERS,
  formatMin,
  type CampusId,
  type DiningPackageId,
  type ItineraryBlock,
  type ItineraryType,
  type MealType,
  type MockState,
} from "./fixtures";
import { CATERERS, catererById, catererRateFor, type CatererOption } from "./catalogs";
import { catererPlanBreakdown, type CateringPlanBreakdown } from "./catering-plan";
import {
  countUnpricedExperiences,
  experienceCostLines,
  experiencesTotalCents,
  type ExperienceCostLine,
} from "./experience-pricing";

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  regular_lunch: "Regular lunch",
  light_lunch: "Light lunch",
  dinner: "Dinner",
};

export function chargeableDays(nights: number): number {
  return nights + 1;
}

export function venueFeeCents(nights: number): number {
  return chargeableDays(nights) * DAILY_VENUE_RATE_CENTS;
}

// ---------- Date-derived duration (the single source for retreat length) ----------
// Date-only, time-zone-safe: all arithmetic is in UTC on YYYY-MM-DD strings.

const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MS_PER_DAY = 86_400_000;

export function parseDateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1));
}

export function addDaysStr(dateStr: string, n: number): string {
  const d = parseDateUTC(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export interface DateDuration {
  valid: boolean;
  days: number;
  nights: number;
  error?: string;
}

// 3–14 inclusive calendar days (arrival and departure both count). nights = departure − arrival.
export function validateDates(arrival: string, departure: string): DateDuration {
  if (!arrival || !departure)
    return { valid: false, days: 0, nights: 0, error: "Enter both arrival and departure dates." };
  const a = parseDateUTC(arrival);
  const d = parseDateUTC(departure);
  if (Number.isNaN(a.getTime()) || Number.isNaN(d.getTime()))
    return { valid: false, days: 0, nights: 0, error: "That doesn't look like a valid date." };
  const nights = Math.round((d.getTime() - a.getTime()) / MS_PER_DAY);
  const days = nights + 1;
  if (nights < 0) return { valid: false, days, nights, error: "Departure is before arrival." };
  if (days < 3)
    return {
      valid: false,
      days,
      nights,
      error: `Retreats need at least 3 calendar days (2 nights). You entered ${days} day${days === 1 ? "" : "s"}.`,
    };
  if (days > 14)
    return {
      valid: false,
      days,
      nights,
      error: `Retreats can be at most 14 calendar days. You entered ${days} days.`,
    };
  return { valid: true, days, nights };
}

// Days from today (local calendar date) to the arrival date.
// Positive = future, 0 = arrival day, negative = past or during retreat.
export function daysUntilArrival(arrivalDate: string): number {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return Math.round(
    (parseDateUTC(arrivalDate).getTime() - parseDateUTC(todayStr).getTime()) / MS_PER_DAY,
  );
}

export function formatDateLong(dateStr: string): string {
  const d = parseDateUTC(dateStr);
  return `${WEEKDAY_SHORT[d.getUTCDay()]}, ${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export function formatDateRange(arrival: string, departure: string): string {
  return `${formatDateLong(arrival)} – ${formatDateLong(departure)}, ${parseDateUTC(departure).getUTCFullYear()}`;
}

export function weekdayName(dateStr: string): string {
  return WEEKDAY_LONG[parseDateUTC(dateStr).getUTCDay()] ?? "";
}

export function dayLabels(arrival: string, departure: string): string[] {
  const { days } = validateDates(arrival, departure);
  if (days < 1) return [];
  const labels: string[] = [];
  for (let i = 0; i < days; i++) {
    const dateStr = addDaysStr(arrival, i);
    let label = weekdayName(dateStr);
    if (i === 0) label += " (arrival)";
    if (i === days - 1) label += " (departure)";
    labels.push(label);
  }
  return labels;
}

export function mealServiceCounts(nights: number): Record<MealType, number> {
  return {
    breakfast: nights,
    regular_lunch: Math.max(nights - 1, 0),
    light_lunch: 2,
    dinner: nights,
  };
}

export function totalMealServices(nights: number): number {
  const c = mealServiceCounts(nights);
  return c.breakfast + c.regular_lunch + c.light_lunch + c.dinner;
}

export function dinerCount(s: Pick<MockState, "headcount" | "hosts" | "staff">): number {
  return s.headcount + s.hosts + s.staff;
}

// Overnight rooming headcount: paying guests + the demo host. Used for rooming flags only —
// ticket revenue stays on paying guests and catering already includes the host via dinerCount.
export function overnightHeadcount(s: Pick<MockState, "headcount" | "hosts">): number {
  return s.headcount + s.hosts;
}

// Estimated rooming capacity for a venue: every listed bed can be shared when double occupancy is
// on. Planning only — not a guaranteed occupancy or sellable inventory limit.
export function planningCapacity(beds: number, doubleOccupancy: boolean): number {
  return beds * (doubleOccupancy ? 2 : 1);
}

export interface MealLine {
  mealType: MealType;
  label: string;
  services: number;
  covers: number;
  rateCents: number;
  subtotalCents: number;
  minimumApplied: boolean;
}

export interface CateringBreakdown {
  packageId: DiningPackageId;
  packageName: string;
  lines: MealLine[];
  mealSubtotalCents: number;
  staffingCents: number;
  deliveryCents: number;
  serviceFeeCents: number;
  totalCents: number;
  totalCovers: number;
}

// Replaces, never adds: callers pass exactly one dining package id.
export function cateringBreakdown(
  packageId: DiningPackageId,
  nights: number,
  diners: number,
): CateringBreakdown {
  const pkg = CATERING_PACKAGES.find((p) => p.id === packageId) ?? CATERING_PACKAGES[0];
  if (!pkg) throw new Error("No catering packages configured");
  const counts = mealServiceCounts(nights);
  const lines: MealLine[] = pkg.meal_rates.map((r) => {
    const services = counts[r.meal_type];
    const covers = services * diners;
    const minimum = r.min_charge_cents ?? 0;
    const perService = Math.max(diners * r.rate_cents, minimum);
    return {
      mealType: r.meal_type,
      label: r.label,
      services,
      covers,
      rateCents: r.rate_cents,
      subtotalCents: services * perService,
      minimumApplied: minimum > diners * r.rate_cents,
    };
  });
  const mealSubtotalCents = lines.reduce((sum, l) => sum + l.subtotalCents, 0);
  const serviceFeeCents = Math.round((mealSubtotalCents * pkg.service_fee_percent) / 100);
  return {
    packageId: pkg.id,
    packageName: pkg.name,
    lines,
    mealSubtotalCents,
    staffingCents: pkg.staffing_charge_cents,
    deliveryCents: pkg.delivery_charge_cents,
    serviceFeeCents,
    totalCents:
      mealSubtotalCents + pkg.staffing_charge_cents + pkg.delivery_charge_cents + serviceFeeCents,
    totalCovers: lines.reduce((sum, l) => sum + l.covers, 0),
  };
}

export function tierPriceCents(tierId: string): number {
  return TIERS.find((t) => t.id === tierId)?.suggested_price_cents ?? 0;
}

// Average suggested ticket across the sample rooming mix (sample pricing).
export function averageTicketCents(): number {
  const total = ROOMING.reduce((sum, r) => sum + tierPriceCents(r.tier_id), 0);
  return Math.round(total / ROOMING.length);
}

// ---------- Campus buyout venue breakdown ----------
// Billed PER DAY (never per night). Cleaning is a separate TBD line, excluded from the subtotal.

export interface VenueBreakdown {
  campusId: CampusId;
  campusName: string;
  days: number;
  standardDailyRateCents: number;
  grossCents: number;
  openingDiscountPercent: number;
  openingDiscountApplied: boolean;
  openingDiscountPerDayCents: number; // derived: standardDailyRate × percent (always computed)
  openingDiscountCents: number; // total across billable days (0 when not applied)
  openingDiscountLabel: string;
  effectiveDailyRateCents: number; // standard − per-day discount (when applied)
  netSubtotalCents: number; // gross − total discount
  cleaningTbd: boolean;
}

// Shared, percentage-based venue math for BOTH campus options. The Opening Retreat Host Discount is
// derived as campus standard daily rate × percent, and the total is per-day × billable days.
// Billed PER DAY. Cleaning is a separate TBD line, excluded from the subtotal.
export function venueBreakdownForDays(
  campusId: CampusId,
  days: number,
  openingDiscountApplied: boolean,
): VenueBreakdown {
  const opt = campusOption(campusId);
  const grossCents = days * opt.standardDailyRateCents;
  const openingDiscountPerDayCents = Math.round(
    (opt.standardDailyRateCents * opt.openingDiscountPercent) / 100,
  );
  const openingDiscountCents = openingDiscountApplied ? openingDiscountPerDayCents * days : 0;
  const effectiveDailyRateCents =
    opt.standardDailyRateCents - (openingDiscountApplied ? openingDiscountPerDayCents : 0);
  const netSubtotalCents = grossCents - openingDiscountCents;
  return {
    campusId: opt.id,
    campusName: opt.name,
    days,
    standardDailyRateCents: opt.standardDailyRateCents,
    grossCents,
    openingDiscountPercent: opt.openingDiscountPercent,
    openingDiscountApplied,
    openingDiscountPerDayCents,
    openingDiscountCents,
    openingDiscountLabel: `Opening Retreat Host Discount (${opt.openingDiscountPercent}% off per day)`,
    effectiveDailyRateCents,
    netSubtotalCents,
    cleaningTbd: true,
  };
}

export function venueBreakdown(
  campusId: CampusId,
  nights: number,
  openingDiscountApplied: boolean,
): VenueBreakdown {
  return venueBreakdownForDays(campusId, chargeableDays(nights), openingDiscountApplied);
}

export interface RetreatSummary {
  arrivalDate: string;
  departureDate: string;
  dateRange: string;
  nights: number;
  days: number;
  diners: number;
  mealServices: number;
  mealCovers: number;
  catering: CateringPlanBreakdown;
  hasUnpricedCatering: boolean;
  venue: VenueBreakdown;
  venueNetCents: number;
  marketingCents: number;
  services: ExperienceCostLine[];
  unpricedExperienceCount: number;
  servicesCents: number;
  cateringCents: number;
  revenueCents: number;
  processingFeeCents: number;
  totalExpensesCents: number;
  profitCents: number;
  marginPct: number;
  costPerGuestCents: number;
  assignedGuests: number;
  unassignedGuests: number;
  bedCount: number; // owner-provided physical beds for the selected venue
  overnightHeadcount: number; // paying guests + host (rooming only)
  planningCapacity: number; // beds × (double ? 2 : 1)
  overPlanningCapacity: boolean; // overnight headcount exceeds planning capacity: needs rooming review
  roomingSubjectToConfirmation: boolean;
  averageTicketCents: number;
}

export function summarize(s: MockState): RetreatSummary {
  const dur = validateDates(s.arrivalDate, s.departureDate);
  const nights = dur.nights;
  const days = dur.days;
  const diners = dinerCount(s);
  const catering = catererPlanBreakdown(
    s.catererPlan,
    s.arrivalDate,
    s.departureDate,
    diners,
    s.preferredCatererId,
  );
  const services = experienceCostLines(s.selectedExperiences, s.headcount);
  const servicesCents = experiencesTotalCents(services);
  const venue = venueBreakdownForDays(s.campusId, days, s.openingDiscountApplied);
  const venueNetCents = venue.netSubtotalCents;
  const avg = averageTicketCents();
  const revenueCents = s.headcount * avg;
  const processingFeeCents = Math.round((revenueCents * PROCESSING_FEE_PCT) / 100);
  const cateringCents = catering.totalCents;
  const operatingCents = venueNetCents + MARKETING_SAMPLE_CENTS + cateringCents + servicesCents;
  const totalExpensesCents = operatingCents + processingFeeCents;
  const profitCents = revenueCents - totalExpensesCents;
  return {
    arrivalDate: s.arrivalDate,
    departureDate: s.departureDate,
    dateRange: formatDateRange(s.arrivalDate, s.departureDate),
    nights,
    days,
    diners,
    mealServices: catering.lines.length,
    mealCovers: catering.totalCovers,
    catering,
    hasUnpricedCatering: catering.hasUnpriced,
    venue,
    venueNetCents,
    marketingCents: MARKETING_SAMPLE_CENTS,
    services,
    servicesCents,
    unpricedExperienceCount: countUnpricedExperiences(services),
    cateringCents,
    revenueCents,
    processingFeeCents,
    totalExpensesCents,
    profitCents,
    marginPct: revenueCents > 0 ? Math.round((profitCents / revenueCents) * 1000) / 10 : 0,
    costPerGuestCents: s.headcount > 0 ? Math.round(operatingCents / s.headcount) : 0,
    assignedGuests: Math.min(s.headcount, ROOMING.length),
    unassignedGuests: Math.max(s.headcount - ROOMING.length, 0),
    bedCount: campusOption(s.campusId).beds,
    overnightHeadcount: overnightHeadcount(s),
    planningCapacity: planningCapacity(campusOption(s.campusId).beds, s.doubleOccupancy),
    overPlanningCapacity:
      overnightHeadcount(s) > planningCapacity(campusOption(s.campusId).beds, s.doubleOccupancy),
    roomingSubjectToConfirmation: s.campusId !== "exclusive",
    averageTicketCents: avg,
  };
}

// One-guest-per-bed (or two-per-bed when double occupancy is on) planning flag. Warns only when the
// inclusive overnight headcount (guests + host) exceeds the selected planning capacity. Not a
// sellable inventory limit, booking rule or confirmed capacity: rooming and actual occupancy stay
// subject to Trembly Bald confirmation.
export function bedPlanningWarning(
  overnight: number,
  campusId: CampusId,
  doubleOccupancy: boolean,
): string {
  const opt = campusOption(campusId);
  const cap = planningCapacity(opt.beds, doubleOccupancy);
  const mode = doubleOccupancy
    ? "double occupancy (up to two per bed)"
    : "single occupancy (one per bed)";
  return `${overnight} overnight attendees is more than the ${cap} estimated rooming capacity for ${opt.name} in ${mode}. Rooming needs confirmation with Trembly Bald.`;
}

// Conflict detection for itinerary edits. Half-open intervals: touching edges do not overlap.
export function blockConflicts(candidate: ItineraryBlock, all: ItineraryBlock[]): string[] {
  const issues: string[] = [];
  if (candidate.end_min <= candidate.start_min) {
    issues.push("End time must be after start time.");
  }
  if (candidate.start_min < DAY_START_MIN || candidate.end_min > DAY_END_MIN) {
    issues.push("Outside the 7:00 AM – 9:00 PM programming day.");
  }
  for (const other of all) {
    if (other.id === candidate.id || other.day !== candidate.day) continue;
    const overlaps = candidate.start_min < other.end_min && other.start_min < candidate.end_min;
    if (!overlaps) continue;
    const window = `${formatMin(other.start_min)}–${formatMin(other.end_min)}`;
    issues.push(
      other.type === "meal"
        ? `Conflicts with ${other.label} (${window}). Meals are protected; choose another time.`
        : `Overlaps ${other.label} (${window}).`,
    );
  }
  return issues;
}

// ---------- Itinerary generation from dates ----------
function mkBlock(
  id: string,
  day: number,
  type: ItineraryType,
  label: string,
  startMin: number,
  endMin: number,
  editable = false,
): ItineraryBlock {
  return { id, day, type, label, start_min: startMin, end_min: endMin, editable };
}

// Builds one day per actual date. Arrival day: check-in 9–11, light lunch, free time, welcome
// dinner (no breakfast). Departure day: breakfast, free time, light lunch, checkout 1 PM (no
// dinner). Middle days: breakfast, regular lunch, dinner, plus sparse sample programming.
// The Friday workshop lands on whichever day is actually a Friday; extra days stay sparse.
export function generateItinerary(arrival: string, departure: string): ItineraryBlock[] {
  const dur = validateDates(arrival, departure);
  if (!dur.valid || dur.days < 3) return [];
  const blocks: ItineraryBlock[] = [];
  for (let i = 0; i < dur.days; i++) {
    const dayNum = i + 1;
    const dateStr = addDaysStr(arrival, i);
    const isFriday = parseDateUTC(dateStr).getUTCDay() === 5;
    const isArrival = dayNum === 1;
    const isDeparture = dayNum === dur.days;
    if (isArrival) {
      blocks.push(mkBlock(`it-d${dayNum}-checkin`, dayNum, "checkin", "Guest check-in", 540, 660));
      blocks.push(
        mkBlock(`it-d${dayNum}-lunch`, dayNum, "meal", "Light lunch (arrival)", 720, 780),
      );
      blocks.push(
        mkBlock(`it-d${dayNum}-free`, dayNum, "free", "Settle in & free time", 780, 1080),
      );
      blocks.push(mkBlock(`it-d${dayNum}-dinner`, dayNum, "meal", "Welcome dinner", 1080, 1140));
    } else if (isDeparture) {
      blocks.push(mkBlock(`it-d${dayNum}-bfast`, dayNum, "meal", "Breakfast", 450, 540));
      blocks.push(mkBlock(`it-d${dayNum}-free`, dayNum, "free", "Free time & packing", 540, 720));
      blocks.push(
        mkBlock(`it-d${dayNum}-lunch`, dayNum, "meal", "Light lunch (departure)", 720, 780),
      );
      blocks.push(
        mkBlock(`it-d${dayNum}-checkout`, dayNum, "checkout", "Guest checkout", 780, 840),
      );
    } else {
      blocks.push(mkBlock(`it-d${dayNum}-bfast`, dayNum, "meal", "Breakfast", 450, 540));
      if (dayNum === 2)
        blocks.push(mkBlock(`it-d${dayNum}-yoga`, dayNum, "activity", "Morning yoga", 570, 630));
      if (dayNum === 3)
        blocks.push(
          mkBlock(`it-d${dayNum}-kayak`, dayNum, "activity", "Guided kayaking", 540, 720),
        );
      blocks.push(mkBlock(`it-d${dayNum}-lunch`, dayNum, "meal", "Regular lunch", 720, 780));
      if (isFriday)
        blocks.push(
          mkBlock(
            `it-d${dayNum}-workshop`,
            dayNum,
            "activity",
            "Friday workshop: Mindful Making",
            840,
            960,
            true,
          ),
        );
      if (!isFriday)
        blocks.push(mkBlock(`it-d${dayNum}-free`, dayNum, "free", "Free time", 780, 1020));
      const isClosingDinner = dayNum === dur.days - 1;
      blocks.push(
        mkBlock(
          `it-d${dayNum}-dinner`,
          dayNum,
          "meal",
          isClosingDinner ? "Closing dinner" : "Dinner",
          1080,
          1140,
        ),
      );
    }
  }
  return blocks;
}

// The 1-based day number for Friday, when it falls on a middle day (not arrival or departure).
export function fridayDayNumber(arrival: string, departure: string): number | null {
  const { days } = validateDates(arrival, departure);
  if (days < 3) return null;
  for (let i = 1; i < days - 1; i++) {
    if (parseDateUTC(addDaysStr(arrival, i)).getUTCDay() === 5) return i + 1;
  }
  return null;
}

// Regenerates the day-by-day itinerary for new dates. Keeps the edited Friday workshop's times and
// any custom Friday activities that still fall on a Friday inside the new range.
export function regenerateItinerary(
  prev: ItineraryBlock[],
  arrival: string,
  departure: string,
): ItineraryBlock[] {
  const fresh = generateItinerary(arrival, departure);
  if (fresh.length === 0) return fresh;
  const { days } = validateDates(arrival, departure);
  const oldWorkshop = prev.find((b) => b.editable);
  const merged = fresh.map((b) =>
    b.editable && oldWorkshop
      ? {
          ...b,
          label: oldWorkshop.label,
          start_min: oldWorkshop.start_min,
          end_min: oldWorkshop.end_min,
        }
      : b,
  );
  const custom = prev.filter(
    (b) =>
      b.id.startsWith("it-custom-") &&
      b.day <= days &&
      parseDateUTC(addDaysStr(arrival, b.day - 1)).getUTCDay() === 5,
  );
  return [...merged, ...custom];
}

// ---------- Profitability Simulator: price-by-accommodation scenario ----------
// Pure, deterministic, integer-cent math. Revenue = Σ(price × sold) per tier. Catering uses the
// forecast guest count: one included paying guest per cabin (sold = cabins) plus non-cabin sales,
// plus optional extra diners (additional cabin occupants). The host is added to diners/overnight
// exactly once and never to ticket revenue. Does not mutate any saved quote.

export interface TierScenarioRow {
  id: string;
  priceCents: number;
  sold: number;
  perCabin: boolean;
}

export interface TierScenarioInput {
  rows: TierScenarioRow[];
  extraDiners: number;
  hosts: number;
  nights: number;
  days: number;
  catererPlan: Record<string, string | null>;
  arrivalDate: string;
  departureDate: string;
  preferredCatererId: string | null;
  selectedExperiences: string[];
  campusId: CampusId;
  openingDiscountApplied: boolean;
  doubleOccupancy: boolean;
}

export interface TierScenarioResult {
  revenueCents: number;
  cateringGuests: number;
  diners: number;
  cateringCents: number;
  hasUnpricedCatering: boolean;
  servicesCents: number;
  venueNetCents: number;
  marketingCents: number;
  processingFeeCents: number;
  totalExpensesCents: number;
  profitCents: number;
  marginPct: number;
  overnight: number;
  planningCapacity: number;
  overCapacity: boolean;
  unpricedExperienceCount: number;
}

export function tierScenario(input: TierScenarioInput): TierScenarioResult {
  let revenueCents = 0;
  let cateringGuests = 0;
  for (const r of input.rows) {
    const sold = Math.max(0, Math.round(r.sold));
    const price = Math.max(0, Math.round(r.priceCents));
    revenueCents += price * sold;
    // One included paying guest per cabin; non-cabin tiers count one guest per sale.
    cateringGuests += sold;
  }
  cateringGuests += Math.max(0, Math.round(input.extraDiners));
  const hosts = Math.max(0, input.hosts);
  const diners = cateringGuests + hosts;
  const catering = catererPlanBreakdown(
    input.catererPlan,
    input.arrivalDate,
    input.departureDate,
    diners,
    input.preferredCatererId,
  );
  const services = experienceCostLines(input.selectedExperiences, cateringGuests);
  const servicesCents = experiencesTotalCents(services);
  const venue = venueBreakdownForDays(input.campusId, input.days, input.openingDiscountApplied);
  const venueNetCents = venue.netSubtotalCents;
  const marketingCents = MARKETING_SAMPLE_CENTS;
  const processingFeeCents = Math.round((revenueCents * PROCESSING_FEE_PCT) / 100);
  const totalExpensesCents =
    venueNetCents + marketingCents + catering.totalCents + servicesCents + processingFeeCents;
  const profitCents = revenueCents - totalExpensesCents;
  const marginPct = revenueCents > 0 ? Math.round((profitCents / revenueCents) * 1000) / 10 : 0;
  const overnight = cateringGuests + hosts;
  const cap = planningCapacity(campusOption(input.campusId).beds, input.doubleOccupancy);
  return {
    revenueCents,
    cateringGuests,
    diners,
    cateringCents: catering.totalCents,
    hasUnpricedCatering: catering.hasUnpriced,
    servicesCents,
    venueNetCents,
    marketingCents,
    processingFeeCents,
    totalExpensesCents,
    profitCents,
    marginPct,
    overnight,
    planningCapacity: cap,
    overCapacity: overnight > cap,
    unpricedExperienceCount: countUnpricedExperiences(services),
  };
}

// Re-export for any callers that referenced the old flat venue constant.
export { DAILY_VENUE_RATE_CENTS, OPENING_DISCOUNT_PERCENT, CAMPUS_OPTIONS, SIM_TIERS };
