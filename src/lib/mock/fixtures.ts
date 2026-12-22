// Mock Host synthetic fixtures — The Reset Retreat (fictional).
// In-memory only. No database, CRM, payment, email, SMS, or account access.
// Money is integer cents. Every rate is a SAMPLE ESTIMATE, labeled as such in the UI.

export type PersonaId = "host" | "admin";
export type DiningPackageId = "cat-signature" | "cat-elevated";
// Venue option ids. UI labels: Exclusive Campus, Cabin Collection, Lodge.
export type CampusId = "exclusive" | "cabin" | "lodge";
export type MealType = "breakfast" | "regular_lunch" | "light_lunch" | "dinner";
export type ItineraryType = "meal" | "activity" | "free" | "checkin" | "checkout";
export type TaskStatus = "not_started" | "in_progress" | "waiting" | "blocked" | "done";

export interface ItineraryBlock {
  id: string;
  day: number; // 1 = arrival day, counting inclusively to the departure day
  type: ItineraryType;
  label: string;
  start_min: number; // minutes after midnight
  end_min: number;
  editable: boolean;
}

export interface MockTask {
  id: string;
  name: string;
  stage: string;
  responsible: string;
  seedStatus: TaskStatus;
}

export interface MockGuest {
  id: string;
  name: string;
  room: string | null;
  waiverComplete: boolean;
}

export interface MockState {
  headcount: number;
  hosts: number;
  staff: number;
  catererPlan: Record<string, string | null>; // key: `${date}:${mealType}` → catererId | null
  campusId: CampusId;
  openingDiscountApplied: boolean; // staff-controlled Opening Retreat Host Discount (either campus)
  doubleOccupancy: boolean; // planning only: up to two people per physical bed when on
  arrivalDate: string; // YYYY-MM-DD — the single source for retreat duration
  departureDate: string; // YYYY-MM-DD
  itinerary: ItineraryBlock[];
  taskStatuses: Record<string, TaskStatus>;
  preferredCatererId: string | null; // default caterer for new meal services
  selectedExperiences: string[]; // design hub: requested experiences (ids)
  messages: Record<string, string[]>; // design hub: demo-only host messages per thread
  guests: MockGuest[]; // guests & rooming: demo roster (sample only)
}

export const RETREAT = {
  name: "The Reset Retreat",
  packageName: "The Retreat Experience",
  plannedGuests: 20,
  planningProgress: 45,
  currentStage: "Design Your Retreat",
  host: "Dana Whitfield (sample host)",
  coordinator: "Taylor Brooks (sample coordinator)",
};

// Default sample dates (Thursday → Sunday). Duration is always derived from these via
// validateDates(), never hardcoded. 3 nights, 4 chargeable calendar days.
export const DEFAULT_ARRIVAL_DATE = "2027-03-04";
export const DEFAULT_DEPARTURE_DATE = "2027-03-07";

export const DAILY_VENUE_RATE_CENTS = 5000_00; // Exclusive Campus standard rate, per chargeable day
export const CABIN_COLLECTION_DAILY_RATE_CENTS = 3000_00; // Cabin Collection standard rate, per day
export const LODGE_DAILY_RATE_CENTS = 2500_00; // Lodge standard rate, per day
export const OPENING_DISCOUNT_PERCENT = 20; // Opening Retreat Host Discount, % of standard daily rate
export const MARKETING_SAMPLE_CENTS = 2500_00; // sample fixed marketing allowance
export const PROCESSING_FEE_PCT = 3; // sample processing fee on gross revenue
export const DAY_START_MIN = 420; // 7:00 AM programming day
export const DAY_END_MIN = 1260; // 9:00 PM programming day

export interface CampusOption {
  id: CampusId;
  name: string;
  shortName: string;
  description: string;
  idealFor: string;
  bedrooms: number; // owner-provided property fact
  beds: number; // owner-provided property fact
  inclusions: string[];
  standardDailyRateCents: number;
  openingDiscountPercent: number; // Opening Retreat Host Discount, % of standard daily rate
}

export const CAMPUS_OPTIONS: CampusOption[] = [
  {
    id: "exclusive",
    name: "Exclusive Campus",
    shortName: "Exclusive Campus",
    description: "All cabins and the Lodge, with full property privacy.",
    idealFor: "Ideal for immersive private retreats.",
    bedrooms: 23,
    beds: 31,
    inclusions: ["All cabins and the Lodge", "Full property privacy"],
    standardDailyRateCents: DAILY_VENUE_RATE_CENTS,
    openingDiscountPercent: OPENING_DISCOUNT_PERCENT,
  },
  {
    id: "cabin",
    name: "Cabin Collection",
    shortName: "Cabin Collection",
    description: "All sleeping cabins except the Lodge.",
    idealFor: "Ideal for privacy and separate accommodations.",
    bedrooms: 15,
    beds: 18,
    inclusions: ["All sleeping cabins except the Lodge", "Other guests may be on property"],
    standardDailyRateCents: CABIN_COLLECTION_DAILY_RATE_CENTS,
    openingDiscountPercent: OPENING_DISCOUNT_PERCENT,
  },
  {
    id: "lodge",
    name: "Lodge",
    shortName: "Lodge",
    description: "The Lodge under one roof.",
    idealFor: "Ideal for intimate retreats.",
    bedrooms: 8,
    beds: 13,
    inclusions: ["The Lodge under one roof", "Other guests may be on property"],
    standardDailyRateCents: LODGE_DAILY_RATE_CENTS,
    openingDiscountPercent: OPENING_DISCOUNT_PERCENT,
  },
];

export function campusOption(id: CampusId): CampusOption {
  return CAMPUS_OPTIONS.find((c) => c.id === id) ?? CAMPUS_OPTIONS[0]!;
}

export interface MealRate {
  meal_type: MealType;
  label: string;
  rate_cents: number; // per cover (sample)
  min_charge_cents: number | null; // minimum per service (sample)
}

export interface CateringPackage {
  id: DiningPackageId;
  name: string;
  description: string;
  meal_rates: MealRate[];
  staffing_charge_cents: number;
  delivery_charge_cents: number;
  service_fee_percent: number;
}

export const SIGNATURE_DINING: CateringPackage = {
  id: "cat-signature",
  name: "Signature Dining",
  description: "Chef-prepared mountain comfort menu, family-style service.",
  staffing_charge_cents: 150_00,
  delivery_charge_cents: 30_00,
  service_fee_percent: 8,
  meal_rates: [
    { meal_type: "breakfast", label: "Breakfast", rate_cents: 20_00, min_charge_cents: null },
    {
      meal_type: "regular_lunch",
      label: "Regular lunch",
      rate_cents: 24_00,
      min_charge_cents: null,
    },
    { meal_type: "light_lunch", label: "Light lunch", rate_cents: 16_00, min_charge_cents: null },
    { meal_type: "dinner", label: "Dinner", rate_cents: 42_00, min_charge_cents: 400_00 },
  ],
};

export const ELEVATED_DINING: CateringPackage = {
  id: "cat-elevated",
  name: "Elevated Dining",
  description: "Premium multi-course menus with a dedicated culinary team.",
  staffing_charge_cents: 260_00,
  delivery_charge_cents: 40_00,
  service_fee_percent: 8,
  meal_rates: [
    { meal_type: "breakfast", label: "Breakfast", rate_cents: 34_00, min_charge_cents: null },
    {
      meal_type: "regular_lunch",
      label: "Regular lunch",
      rate_cents: 38_00,
      min_charge_cents: null,
    },
    { meal_type: "light_lunch", label: "Light lunch", rate_cents: 26_00, min_charge_cents: null },
    { meal_type: "dinner", label: "Dinner", rate_cents: 72_00, min_charge_cents: 800_00 },
  ],
};

export const CATERING_PACKAGES: CateringPackage[] = [SIGNATURE_DINING, ELEVATED_DINING];

export interface AccomTier {
  id: string;
  name: string;
  standard_positions: number;
  suggested_price_cents: number;
}

export const TIERS: AccomTier[] = [
  {
    id: "tier-shared-shared",
    name: "Shared room, shared bathroom",
    standard_positions: 8,
    suggested_price_cents: 2150_00,
  },
  {
    id: "tier-shared-ensuite",
    name: "Shared room, ensuite",
    standard_positions: 4,
    suggested_price_cents: 2250_00,
  },
  {
    id: "tier-loft",
    name: "Open loft sleeping space",
    standard_positions: 2,
    suggested_price_cents: 2300_00,
  },
  {
    id: "tier-small-private",
    name: "Small private room",
    standard_positions: 1,
    suggested_price_cents: 2300_00,
  },
  {
    id: "tier-private-shared",
    name: "Private room, shared bathroom",
    standard_positions: 6,
    suggested_price_cents: 2450_00,
  },
  {
    id: "tier-king",
    name: "Private king bedroom",
    standard_positions: 2,
    suggested_price_cents: 2550_00,
  },
  {
    id: "tier-private-ensuite",
    name: "Private room, ensuite",
    standard_positions: 2,
    suggested_price_cents: 2750_00,
  },
  {
    id: "tier-cabin",
    name: "Entire private cabin",
    standard_positions: 3,
    suggested_price_cents: 3250_00,
  },
];

// ---------- Profitability Simulator accommodation catalog ----------
// Pure sample constants (same suggested prices as TIERS). Labels match what a guest selects.
// maxCount is a sample catalog planning amount for the full campus — NOT live availability, and
// not a per-venue allocation. perCabin = priced per cabin and counted once for catering (one
// included paying guest per cabin by default; extra diners specified separately in the simulator).
export interface SimTier {
  id: string;
  label: string; // guest-facing label
  maxCount: number; // sample catalog planning amount
  suggestedPriceCents: number;
  perCabin: boolean;
}

export const SIM_TIERS: SimTier[] = [
  {
    id: "sim-shared-shared",
    label: "Shared room · shared bathroom",
    maxCount: 8,
    suggestedPriceCents: 2150_00,
    perCabin: false,
  },
  {
    id: "sim-shared-ensuite",
    label: "Shared room · ensuite bathroom",
    maxCount: 4,
    suggestedPriceCents: 2250_00,
    perCabin: false,
  },
  {
    id: "sim-loft",
    label: "Open loft · two-guest cabin",
    maxCount: 2,
    suggestedPriceCents: 2300_00,
    perCabin: false,
  },
  {
    id: "sim-small-private",
    label: "Small private bedroom",
    maxCount: 1,
    suggestedPriceCents: 2300_00,
    perCabin: false,
  },
  {
    id: "sim-private-shared",
    label: "Private bedroom · shared bathroom",
    maxCount: 6,
    suggestedPriceCents: 2450_00,
    perCabin: false,
  },
  {
    id: "sim-king",
    label: "Private bedroom · king bed",
    maxCount: 2,
    suggestedPriceCents: 2550_00,
    perCabin: false,
  },
  {
    id: "sim-private-ensuite",
    label: "Private bedroom · ensuite bathroom",
    maxCount: 2,
    suggestedPriceCents: 2750_00,
    perCabin: false,
  },
  {
    id: "sim-cabin",
    label: "Entire private cabin",
    maxCount: 3,
    suggestedPriceCents: 3250_00,
    perCabin: true,
  },
];

// Default expected-sold mix for the 20-paying-guest demo (sums to 20 guests across non-cabin tiers).
export const SIM_DEFAULT_SOLD: Record<string, number> = {
  "sim-shared-shared": 8,
  "sim-shared-ensuite": 4,
  "sim-loft": 2,
  "sim-small-private": 1,
  "sim-private-shared": 4,
  "sim-king": 1,
  "sim-private-ensuite": 0,
  "sim-cabin": 0,
};

export const ROOMING: { guest: string; tier_id: string; room: string }[] = [
  { guest: "Avery Lin", tier_id: "tier-cabin", room: "Cabin 4" },
  { guest: "Jordan Patel", tier_id: "tier-cabin", room: "Cabin 5" },
  { guest: "Riley Cohen", tier_id: "tier-private-ensuite", room: "Lodge 12" },
  { guest: "Sam Rivera", tier_id: "tier-private-ensuite", room: "Lodge 14" },
  { guest: "Casey Brooks", tier_id: "tier-king", room: "Lodge 8" },
  { guest: "Morgan Lee", tier_id: "tier-king", room: "Lodge 9" },
  { guest: "Drew Park", tier_id: "tier-small-private", room: "Lodge 3" },
  { guest: "Quinn Avery", tier_id: "tier-loft", room: "Loft A" },
  { guest: "Tatum Reyes", tier_id: "tier-loft", room: "Loft A" },
  { guest: "Harper Sims", tier_id: "tier-shared-ensuite", room: "Lodge 6" },
  { guest: "Indigo Hart", tier_id: "tier-shared-ensuite", room: "Lodge 6" },
  { guest: "Marlowe Cole", tier_id: "tier-shared-ensuite", room: "Lodge 7" },
  { guest: "Sage Webb", tier_id: "tier-shared-ensuite", room: "Lodge 7" },
  { guest: "Ellis Vaughan", tier_id: "tier-private-shared", room: "Lodge 4" },
  { guest: "Rowan Dale", tier_id: "tier-private-shared", room: "Lodge 4" },
  { guest: "Phoenix Akra", tier_id: "tier-private-shared", room: "Lodge 5" },
  { guest: "Bryn Holloway", tier_id: "tier-private-shared", room: "Lodge 5" },
  { guest: "Kit Sorenson", tier_id: "tier-shared-shared", room: "Sample Room A" },
  { guest: "Wren Calder", tier_id: "tier-shared-shared", room: "Sample Room B" },
  { guest: "Asa Dempsey", tier_id: "tier-shared-shared", room: "Sample Room C" },
];

export const TASKS: MockTask[] = [
  {
    id: "task-contract",
    name: "Retreat agreement & deposit",
    stage: "Getting Started",
    responsible: "Host",
    seedStatus: "done",
  },
  {
    id: "task-dates",
    name: "Property dates held",
    stage: "Getting Started",
    responsible: "Coordinator",
    seedStatus: "done",
  },
  {
    id: "task-brief",
    name: "Retreat design brief (38 questions)",
    stage: "Design Your Retreat",
    responsible: "Host",
    seedStatus: "in_progress",
  },
  {
    id: "task-avatar",
    name: "Ideal guest exercises (62 questions)",
    stage: "Design Your Retreat",
    responsible: "Host",
    seedStatus: "not_started",
  },
  {
    id: "task-pricing",
    name: "Approve offer & pricing",
    stage: "Pricing & Experiences",
    responsible: "Host",
    seedStatus: "waiting",
  },
  {
    id: "task-vendor",
    name: "Kayak vendor insurance & capacity",
    stage: "Pricing & Experiences",
    responsible: "Coordinator",
    seedStatus: "not_started",
  },
  {
    id: "task-rooming",
    name: "Confirm roommate requests",
    stage: "Prepare for Your Guests",
    responsible: "Coordinator",
    seedStatus: "not_started",
  },
];

// Seed itinerary. 3 nights → 10 meal services (3 breakfasts, 2 regular lunches, 2 light lunches, 3 dinners).
const B = (
  id: string,
  day: number,
  type: ItineraryType,
  label: string,
  start_min: number,
  end_min: number,
  editable = false,
): ItineraryBlock => ({ id, day, type, label, start_min, end_min, editable });

export const SEED_ITINERARY: ItineraryBlock[] = [
  B("it-d1-checkin", 1, "checkin", "Guest check-in", 540, 660),
  B("it-d1-lunch", 1, "meal", "Light lunch (arrival)", 720, 780),
  B("it-d1-free", 1, "free", "Settle in & free time", 780, 1020),
  B("it-d1-dinner", 1, "meal", "Welcome dinner", 1080, 1140),
  B("it-d2-bfast", 2, "meal", "Breakfast", 450, 540),
  B("it-d2-yoga", 2, "activity", "Morning yoga", 570, 630),
  B("it-d2-lunch", 2, "meal", "Regular lunch", 720, 780),
  B("it-d2-workshop", 2, "activity", "Friday workshop: Mindful Making", 840, 960, true),
  B("it-d2-dinner", 2, "meal", "Dinner", 1080, 1140),
  B("it-d3-bfast", 3, "meal", "Breakfast", 450, 540),
  B("it-d3-kayak", 3, "activity", "Guided kayaking", 540, 720),
  B("it-d3-lunch", 3, "meal", "Regular lunch", 720, 780),
  B("it-d3-free", 3, "free", "Free time", 780, 1020),
  B("it-d3-dinner", 3, "meal", "Closing dinner", 1080, 1140),
  B("it-d4-bfast", 4, "meal", "Breakfast", 450, 540),
  B("it-d4-free", 4, "free", "Free time & packing", 540, 660),
  B("it-d4-lunch", 4, "meal", "Light lunch (departure)", 720, 780),
  B("it-d4-checkout", 4, "checkout", "Guest checkout", 780, 840),
];

// Sample room labels for the demo roster. Not live inventory — no syncing.
export const SAMPLE_ROOMS = [
  "Cabin 4",
  "Cabin 5",
  "Cabin 9",
  "Lodge 3",
  "Lodge 4",
  "Lodge 5",
  "Lodge 6",
  "Lodge 7",
  "Lodge 8",
  "Lodge 9",
  "Lodge 12",
  "Lodge 14",
  "Loft A",
  "Sample Room A",
  "Sample Room B",
  "Sample Room C",
];

export const SEED_GUESTS: MockGuest[] = ROOMING.map((r, i) => ({
  id: `guest-${i + 1}`,
  name: r.guest,
  room: r.room,
  waiverComplete: false,
}));

export const SEED_STATE: MockState = {
  headcount: RETREAT.plannedGuests,
  hosts: 1,
  staff: 0,
  catererPlan: {},
  campusId: "exclusive",
  openingDiscountApplied: true,
  doubleOccupancy: false,
  arrivalDate: DEFAULT_ARRIVAL_DATE,
  departureDate: DEFAULT_DEPARTURE_DATE,
  itinerary: SEED_ITINERARY,
  taskStatuses: {},
  preferredCatererId: "cat-hearth",
  selectedExperiences: ["exp-yoga"],
  messages: {},
  guests: SEED_GUESTS,
};

export function cloneState(): MockState {
  return JSON.parse(JSON.stringify(SEED_STATE)) as MockState;
}

export function formatMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const ampm = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
}
