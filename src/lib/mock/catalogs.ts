// Design-hub catalogs for the Mock Host preview: caterers (with sample meal rates),
// experiences (with billing basis), and message threads. Fictional, sample-only. No provider
// calls or bookings. Split from fixtures.ts to keep that module focused on state and core types.
import { RETREAT, type MealType, type MockGuest } from "./fixtures";

// ---------- Caterers ----------
// Each caterer carries its own SAMPLE meal rates per meal type (per diner). A missing
// meal type means "Request a quote" — it is never assumed to be $0. Rates reuse the old
// Signature/Elevated schedules as illustrative provider pricing, clearly labeled sample.
export interface CatererMealRate {
  rate_cents: number; // per cover (sample estimate)
  min_charge_cents: number | null; // minimum per service (sample)
}

export interface CatererOption {
  id: string;
  name: string;
  description: string;
  threadId: string; // message thread for this caterer
  mealRates: Partial<Record<MealType, CatererMealRate>>; // missing = quote required
  staffing_charge_cents: number; // sample flat per caterer (per event)
  delivery_charge_cents: number; // sample flat per caterer (per event)
  service_fee_percent: number; // sample % applied to that caterer's meal subtotal
}

export const CATERERS: CatererOption[] = [
  {
    id: "cat-hearth",
    name: "Hearth & Hollow Kitchen",
    description: "Seasonal mountain comfort menus, family-style service.",
    threadId: "thread-caterer-hearth",
    staffing_charge_cents: 150_00,
    delivery_charge_cents: 30_00,
    service_fee_percent: 8,
    mealRates: {
      breakfast: { rate_cents: 20_00, min_charge_cents: null },
      regular_lunch: { rate_cents: 24_00, min_charge_cents: null },
      light_lunch: { rate_cents: 16_00, min_charge_cents: null },
      dinner: { rate_cents: 42_00, min_charge_cents: 400_00 },
    },
  },
  {
    id: "cat-ridge",
    name: "Ridgeline Provisions",
    description: "Elevated multi-course menus with a dedicated culinary team.",
    threadId: "thread-caterer-ridge",
    staffing_charge_cents: 260_00,
    delivery_charge_cents: 40_00,
    service_fee_percent: 8,
    mealRates: {
      breakfast: { rate_cents: 34_00, min_charge_cents: null },
      regular_lunch: { rate_cents: 38_00, min_charge_cents: null },
      light_lunch: { rate_cents: 26_00, min_charge_cents: null },
      dinner: { rate_cents: 72_00, min_charge_cents: 800_00 },
    },
  },
  {
    id: "cat-fern",
    name: "Fern & Fig Catering",
    description: "Light, plant-forward menus with flexible dietary options.",
    threadId: "thread-caterer-fern",
    staffing_charge_cents: 0,
    delivery_charge_cents: 0,
    service_fee_percent: 0,
    // No sample rates published — every meal is "Request a quote".
    mealRates: {},
  },
];

export function catererById(id: string): CatererOption | undefined {
  return CATERERS.find((c) => c.id === id);
}

// Returns the sample rate for a caterer + meal type, or undefined when a quote is required.
export function catererRateFor(
  caterer: CatererOption,
  mealType: MealType,
): CatererMealRate | undefined {
  return caterer.mealRates[mealType];
}

// ---------- Experiences ----------
// billing "per_person"        → sample rate × paying guests (minimum applies, e.g. kayaking).
// billing "per_group_session" → sample rate × sessions, one charge for the whole group.
// sampleRateCents null        → "Request a quote". Never assumed to be $0.
export type ExperienceBilling = "per_person" | "per_group_session";

export interface ExperienceOption {
  id: string;
  name: string;
  category: string;
  description: string;
  billing: ExperienceBilling;
  sampleRateCents: number | null; // sample estimate per guest or per group session
  minimumCents: number | null; // sample minimum charge (per-person billing)
  threadId: string | null; // deep-link target in Messages
}

export function isQuoteOnly(exp: ExperienceOption): boolean {
  return exp.sampleRateCents === null;
}

export const EXPERIENCES: ExperienceOption[] = [
  {
    id: "exp-yoga",
    name: "Yoga sessions",
    category: "Wellness & relaxation",
    description: "Morning and evening guided yoga for the whole group.",
    billing: "per_group_session",
    sampleRateCents: 250_00,
    minimumCents: null,
    threadId: "thread-yoga",
  },
  {
    id: "exp-massage",
    name: "Massage therapy",
    category: "Wellness & relaxation",
    description: "In-house massage therapy, booked by each guest.",
    billing: "per_person",
    sampleRateCents: null,
    minimumCents: null,
    threadId: "thread-massage",
  },
  {
    id: "exp-reiki",
    name: "Reiki Session",
    category: "Wellness & relaxation",
    description: "Individual Reiki session, booked by each guest.",
    billing: "per_person",
    sampleRateCents: 100_00,
    minimumCents: null,
    threadId: "thread-practitioner",
  },
  {
    id: "exp-sound",
    name: "Sound healing",
    category: "Wellness & relaxation",
    description: "Group sound bath session.",
    billing: "per_group_session",
    sampleRateCents: null,
    minimumCents: null,
    threadId: "thread-practitioner",
  },
  {
    id: "exp-breathwork",
    name: "Breathwork",
    category: "Wellness & relaxation",
    description: "Facilitated breathwork journey.",
    billing: "per_group_session",
    sampleRateCents: null,
    minimumCents: null,
    threadId: "thread-practitioner",
  },
  {
    id: "exp-hiking",
    name: "Guided hiking",
    category: "Outdoor adventures",
    description: "Guided trail hike on the property and surrounding ridges.",
    billing: "per_person",
    sampleRateCents: null,
    minimumCents: null,
    threadId: null,
  },
  {
    id: "exp-kayaking",
    name: "Guided kayaking",
    category: "Outdoor adventures",
    description: "Per-guest guided kayaking excursion.",
    billing: "per_person",
    sampleRateCents: 85_00,
    minimumCents: 500_00,
    threadId: null,
  },
  {
    id: "exp-welcome",
    name: "Welcome gift upgrade",
    category: "Hospitality upgrades",
    description: "Customized welcome gifts beyond the standard included bag.",
    billing: "per_person",
    sampleRateCents: null,
    minimumCents: null,
    threadId: null,
  },
  {
    id: "exp-shuttle",
    name: "Shuttle transportation",
    category: "Transportation",
    description: "Group shuttle from the airport to the property.",
    billing: "per_group_session",
    sampleRateCents: null,
    minimumCents: null,
    threadId: null,
  },
];

// ---------- Message threads ----------
export interface MessageThread {
  id: string;
  label: string;
  who: string;
  seed: { from: "them" | "me"; text: string }[];
}

export const MESSAGE_THREADS: MessageThread[] = [
  {
    id: "thread-trembly",
    label: "Trembly Bald",
    who: "Taylor Brooks, your coordinator",
    seed: [
      {
        from: "them",
        text: "Hi Dana! Welcome to your planning portal. I'm your coordinator for The Reset Retreat.",
      },
      {
        from: "them",
        text: "Whenever you have a question about dates, rooming, or next steps, message me here.",
      },
      { from: "me", text: "Thanks Taylor! Excited to get started." },
    ],
  },
  {
    id: "thread-yoga",
    label: "Yoga instructor",
    who: "Priya Anand, RYT 500",
    seed: [
      { from: "them", text: "Hi Dana! I'd love to lead yoga for The Reset Retreat." },
      {
        from: "them",
        text: "Let me know how many sessions and your group size, and I'll share availability.",
      },
    ],
  },
  {
    id: "thread-massage",
    label: "Massage practitioner",
    who: "Mara Quinn, LMT",
    seed: [
      { from: "them", text: "Hi Dana! I offer in-house massage therapy for retreat groups." },
      {
        from: "them",
        text: "Share your group size and preferred times and I'll send options.",
      },
    ],
  },
  {
    id: "thread-practitioner",
    label: "Wellness practitioner",
    who: "Mara Quinn, LMT",
    seed: [
      {
        from: "them",
        text: "Hi Dana, I offer sound healing and breathwork for retreat groups.",
      },
      {
        from: "them",
        text: "Let me know which sessions interest you and your group size, and I'll send availability.",
      },
    ],
  },
];

// Each caterer gets its own demo thread, keyed by the caterer's threadId.
export function catererThread(caterer: CatererOption): MessageThread {
  return {
    id: caterer.threadId,
    label: caterer.name,
    who: caterer.name,
    seed: [
      { from: "them", text: `Hello! We'd love to support ${RETREAT.name}.` },
      {
        from: "them",
        text: "Share your guest count and any dietary needs and we'll prepare a quote.",
      },
    ],
  };
}

// Each guest in the demo roster gets a distinct thread keyed by their stable guest id, so messages
// stay separate per guest and persist in the shared mock session. Demo-only, no real contact data.
export function guestThread(guest: MockGuest): MessageThread {
  return {
    id: `thread-guest-${guest.id}`,
    label: guest.name,
    who: "Registered guest",
    seed: [{ from: "them", text: `Hi! I'm excited about ${RETREAT.name}.` }],
  };
}

export function threadById(id: string): MessageThread | undefined {
  return MESSAGE_THREADS.find((t) => t.id === id);
}
