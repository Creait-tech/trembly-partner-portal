// Trembly Bald — Central Calculation Engine
// Pure, deterministic, tested functions shared by builder, simulator, and server revalidation.
// All monetary values are integer cents. Consistent rounding (round half up).

export const DAILY_VENUE_RATE_CENTS = 500_00; // $5,000 reference rate
export const MIN_DURATION_NIGHTS = 2;

export interface DurationInput {
  arrivalDate: string; // ISO date
  departureDate: string; // ISO date
}

export interface VenueResult {
  nights: number;
  chargeableDays: number;
  dailyRateCents: number;
  estimatedFeeCents: number;
  discountPercent: number;
  discountedFeeCents: number;
}

/** nights = departure - arrival; chargeableDays = nights + 1 */
export function calcNights(arrival: string, departure: string): number {
  const a = new Date(arrival + "T00:00:00Z").getTime();
  const d = new Date(departure + "T00:00:00Z").getTime();
  if (isNaN(a) || isNaN(d) || d <= a) return 0;
  return Math.round((d - a) / (1000 * 60 * 60 * 24));
}

export function calcChargeableDays(nights: number): number {
  return nights + 1;
}

export function calcVenueFee(
  input: DurationInput & {
    dailyRateCents?: number;
    discountPercent?: number;
    contractedFeeCents?: number | null;
  },
): VenueResult {
  const nights = calcNights(input.arrivalDate, input.departureDate);
  const chargeableDays = calcChargeableDays(nights);
  const dailyRateCents = input.dailyRateCents ?? DAILY_VENUE_RATE_CENTS;
  const discountPercent = input.discountPercent ?? 0;
  const estimatedFeeCents = chargeableDays * dailyRateCents;
  const discountedFeeCents = Math.round(estimatedFeeCents * (1 - discountPercent / 100));
  // Signed contracted fee always takes precedence — caller handles that separately.
  return {
    nights,
    chargeableDays,
    dailyRateCents,
    estimatedFeeCents,
    discountPercent,
    discountedFeeCents,
  };
}

// ---------- Catering ----------
// For N nights: breakfasts=N, regularLunches=N-1, lightLunches=2, dinners=N, total=3N+1

export interface MealQuantities {
  breakfasts: number;
  regularLunches: number;
  lightLunches: number;
  dinners: number;
  totalServices: number;
}

export function calcMealQuantities(nights: number): MealQuantities {
  const n = Math.max(0, nights);
  return {
    breakfasts: n,
    regularLunches: Math.max(0, n - 1),
    lightLunches: 2,
    dinners: n,
    totalServices: 3 * n + 1,
  };
}

export interface MealRate {
  mealType: string;
  rateCents: number;
  minChargeCents?: number | null;
}

export interface CateringInput {
  nights: number;
  diners: number;
  rates: MealRate[];
  staffingChargeCents?: number;
  deliveryChargeCents?: number;
  serviceFeePercent?: number;
}

export interface CateringResult {
  quantities: MealQuantities;
  totalCovers: number;
  mealCostsCents: Record<string, number>;
  subtotalCents: number;
  staffingCents: number;
  deliveryCents: number;
  serviceFeeCents: number;
  totalCents: number;
}

/** Total diners × total services = total covers (when all attend all). */
export function calcTotalCovers(nights: number, diners: number): number {
  return calcMealQuantities(nights).totalServices * Math.max(0, diners);
}

export function calcCateringCost(input: CateringInput): CateringResult {
  const quantities = calcMealQuantities(input.nights);
  const diners = Math.max(0, input.diners);
  const rateMap = new Map(input.rates.map((r) => [r.mealType, r]));

  const mealCostsCents: Record<string, number> = {};
  let subtotalCents = 0;

  const compute = (mealType: string, count: number) => {
    const rate = rateMap.get(mealType);
    if (!rate || count === 0) {
      mealCostsCents[mealType] = 0;
      return;
    }
    const covers = count * diners;
    let cost = covers * rate.rateCents;
    if (rate.minChargeCents) cost = Math.max(cost, rate.minChargeCents);
    mealCostsCents[mealType] = cost;
    subtotalCents += cost;
  };

  compute("breakfast", quantities.breakfasts);
  compute("regular_lunch", quantities.regularLunches);
  compute("light_lunch", quantities.lightLunches);
  compute("dinner", quantities.dinners);

  const totalCovers = calcTotalCovers(input.nights, diners);
  const staffingCents = input.staffingChargeCents ?? 0;
  const deliveryCents = input.deliveryChargeCents ?? 0;
  const serviceFeeCents = Math.round(
    (subtotalCents + staffingCents + deliveryCents) * ((input.serviceFeePercent ?? 0) / 100),
  );
  const totalCents = subtotalCents + staffingCents + deliveryCents + serviceFeeCents;

  return {
    quantities,
    totalCovers,
    mealCostsCents,
    subtotalCents,
    staffingCents,
    deliveryCents,
    serviceFeeCents,
    totalCents,
  };
}

// ---------- Service pricing ----------
export interface ServicePricingInput {
  pricingMethod: string;
  unitPriceCents?: number | null | undefined;
  quantity?: number | undefined;
  participants?: number | undefined;
  sessions?: number | undefined;
  hours?: number | undefined;
  minChargeCents?: number | null | undefined;
}

export interface ServicePricingResult {
  costCents: number;
  isUnpriced: boolean;
}

export function calcServicePrice(input: ServicePricingInput): ServicePricingResult {
  const { pricingMethod, unitPriceCents, minChargeCents } = input;
  if (unitPriceCents == null) {
    return { costCents: 0, isUnpriced: true };
  }
  let cost = 0;
  switch (pricingMethod) {
    case "flat":
      cost = unitPriceCents;
      break;
    case "per_person":
      cost = (input.participants ?? 0) * unitPriceCents;
      break;
    case "per_session":
      cost = (input.sessions ?? 0) * unitPriceCents;
      break;
    case "per_hour":
      cost = Math.round((input.hours ?? 0) * unitPriceCents);
      break;
    case "per_day":
      cost = (input.quantity ?? 0) * unitPriceCents;
      break;
    case "per_night":
      cost = (input.quantity ?? 0) * unitPriceCents;
      break;
    case "per_meal":
      cost = (input.quantity ?? 0) * unitPriceCents;
      break;
    case "per_vehicle":
      cost = (input.quantity ?? 0) * unitPriceCents;
      break;
    case "per_trip":
      cost = (input.quantity ?? 0) * unitPriceCents;
      break;
    case "per_item":
      cost = (input.quantity ?? 0) * unitPriceCents;
      break;
    case "per_equipment_unit":
      cost = (input.quantity ?? 0) * unitPriceCents;
      break;
    case "tiered":
    case "min_charge":
      cost = unitPriceCents;
      break;
    case "custom_quote":
      return { costCents: 0, isUnpriced: true };
    default:
      cost = unitPriceCents;
  }
  if (minChargeCents) cost = Math.max(cost, minChargeCents);
  return { costCents: cost, isUnpriced: false };
}

// ---------- Payment milestones ----------
export interface Milestone {
  label: string;
  percent: number;
  amountCents: number;
  dueDate: string | null;
}

export function calcPaymentMilestones(
  baseFeeCents: number,
  arrivalDate: string,
  contractSignedDate: string,
): Milestone[] {
  const signed = new Date(contractSignedDate + "T00:00:00Z").getTime();
  const arrival = new Date(arrivalDate + "T00:00:00Z").getTime();
  const daysToArrival = Math.round((arrival - signed) / (1000 * 60 * 60 * 24));

  const t90 = new Date(arrival - 90 * 86400000).toISOString().slice(0, 10);
  const t30 = new Date(arrival - 30 * 86400000).toISOString().slice(0, 10);

  if (daysToArrival <= 30) {
    return [
      {
        label: "Due at signing",
        percent: 100,
        amountCents: baseFeeCents,
        dueDate: contractSignedDate,
      },
    ];
  }
  if (daysToArrival <= 90) {
    return [
      {
        label: "Due at signing",
        percent: 60,
        amountCents: Math.round(baseFeeCents * 0.6),
        dueDate: contractSignedDate,
      },
    ];
  }
  return [
    {
      label: "At signing",
      percent: 30,
      amountCents: Math.round(baseFeeCents * 0.3),
      dueDate: contractSignedDate,
    },
    {
      label: "90 days before arrival",
      percent: 30,
      amountCents: Math.round(baseFeeCents * 0.3),
      dueDate: t90,
    },
    {
      label: "30 days before arrival",
      percent: 40,
      amountCents: Math.round(baseFeeCents * 0.4),
      dueDate: t30,
    },
  ];
}

// ---------- Profitability ----------
export interface ProfitabilityInput {
  grossRevenueCents: number;
  fixedCostsCents: number;
  variableCostsCents: number;
  processingFeePercent: number;
}

export function calcProfitability(input: ProfitabilityInput) {
  const fees = Math.round(input.grossRevenueCents * (input.processingFeePercent / 100));
  const totalExpenses = input.fixedCostsCents + input.variableCostsCents + fees;
  const profit = input.grossRevenueCents - totalExpenses;
  const margin = input.grossRevenueCents > 0 ? (profit / input.grossRevenueCents) * 100 : 0;
  return { fees, totalExpenses, profit, margin };
}

export function calcRequiredAvgTicket(
  costsBeforeFeesCents: number,
  desiredProfitCents: number,
  expectedGuests: number,
  processingFeePercent: number,
): number | null {
  if (expectedGuests <= 0) return null;
  const denom = expectedGuests * (1 - processingFeePercent / 100);
  if (denom <= 0) return null;
  return Math.round((costsBeforeFeesCents + desiredProfitCents) / denom);
}

export function calcBreakEvenGuests(
  fixedCostsCents: number,
  netTicketPerGuestCents: number,
  variableCostPerGuestCents: number,
): number {
  const contribution = netTicketPerGuestCents - variableCostPerGuestCents;
  if (contribution <= 0) return Infinity;
  return Math.ceil(fixedCostsCents / contribution);
}

// ---------- Formatting helpers ----------
export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function formatCentsRange(min: number, max: number): string {
  return `${formatCents(min)}–${formatCents(max)}`;
}
