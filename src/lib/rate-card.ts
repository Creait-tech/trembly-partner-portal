// Trembly Bald venue rate card (approved Dec 15, 2026).
// The venue price a host sees always comes from here. A retreat's signed total, once the
// team enters it, replaces the estimate everywhere.
import { addDays, parseISO } from "date-fns";

export type VenueOptionId = "full_campus" | "cabin_collection" | "lodge";

export interface VenueOption {
  id: VenueOptionId;
  name: string;
  description: string;
  weeknightCents: number; // Sunday to Thursday nights
  weekendCents: number; // Friday and Saturday nights
  cleaningCents: number;
  cabins: number;
  includedGuests: number | null;
  extraGuestPerNightCents: number | null;
  maxGuests: number;
}

export const VENUE_OPTIONS: VenueOption[] = [
  {
    id: "full_campus",
    name: "Full Campus Buyout",
    description: "All 10 cabins including The Lodge. The whole property is yours.",
    weeknightCents: 2500_00,
    weekendCents: 2850_00,
    cleaningCents: 1100_00,
    cabins: 10,
    includedGuests: 31,
    extraGuestPerNightCents: 50_00,
    maxGuests: 62,
  },
  {
    id: "cabin_collection",
    name: "Cabin Collection",
    description: "Nine cabins, without The Lodge.",
    weeknightCents: 1450_00,
    weekendCents: 1550_00,
    cleaningCents: 650_00,
    cabins: 9,
    includedGuests: null,
    extraGuestPerNightCents: null,
    maxGuests: 36,
  },
  {
    id: "lodge",
    name: "Lodge Buyout",
    description: "The Lodge on its own: eight bedrooms and the great room.",
    weeknightCents: 1050_00,
    weekendCents: 1300_00,
    cleaningCents: 450_00,
    cabins: 1,
    includedGuests: null,
    extraGuestPerNightCents: null,
    maxGuests: 26,
  },
];

export const MIN_NIGHTS = 2;
export const SALES_TAX_RATE = 0.07; // Georgia + Stephens County sales tax
export const LODGING_TAX_RATE = 0.05; // Stephens County lodging tax
export const STATE_HOTEL_FEE_CENTS = 5_00; // Georgia fee, per cabin per night
export const DEPOSIT_SHARE = 0.25; // a quarter now, the rest 30 days before arrival
export const BALANCE_DUE_DAYS_BEFORE = 30;

export function venueOption(id: string | null | undefined): VenueOption {
  return VENUE_OPTIONS.find((o) => o.id === id) ?? VENUE_OPTIONS[0]!;
}

export interface VenueEstimate {
  option: VenueOption;
  nights: number;
  weeknights: number;
  weekendNights: number;
  lodgingCents: number;
  extraGuests: number;
  extraGuestCents: number;
  cleaningCents: number;
  taxCents: number;
  stateFeeCents: number;
  totalCents: number;
  depositCents: number;
  balanceCents: number;
  balanceDue: Date | null;
  meetsMinimum: boolean;
}

/** Price a stay. `guests` only matters for Full Campus above its included 31. */
export function estimateVenue(
  optionId: string | null | undefined,
  arrival: string | null,
  departure: string | null,
  guests = 0,
): VenueEstimate | null {
  if (!arrival || !departure) return null;
  const option = venueOption(optionId);
  const start = parseISO(arrival);
  const end = parseISO(departure);
  const nights = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  if (!Number.isFinite(nights) || nights < 1) return null;

  let weekendNights = 0;
  for (let i = 0; i < nights; i++) {
    const day = addDays(start, i).getDay(); // the night of this date
    if (day === 5 || day === 6) weekendNights++;
  }
  const weeknights = nights - weekendNights;
  const lodgingCents = weeknights * option.weeknightCents + weekendNights * option.weekendCents;

  const extraGuests =
    option.includedGuests != null ? Math.max(0, Math.min(guests, option.maxGuests) - option.includedGuests) : 0;
  const extraGuestCents = extraGuests * (option.extraGuestPerNightCents ?? 0) * nights;

  const roomRevenue = lodgingCents + extraGuestCents;
  // Lodging carries sales + lodging tax; cleaning carries sales tax only.
  const taxCents = Math.round(
    roomRevenue * (SALES_TAX_RATE + LODGING_TAX_RATE) + option.cleaningCents * SALES_TAX_RATE,
  );
  const stateFeeCents = STATE_HOTEL_FEE_CENTS * option.cabins * nights;
  const totalCents = roomRevenue + option.cleaningCents + taxCents + stateFeeCents;
  // Deposits are quoted in whole dollars.
  const depositCents = Math.round(((roomRevenue + option.cleaningCents) * DEPOSIT_SHARE) / 100) * 100;

  return {
    option,
    nights,
    weeknights,
    weekendNights,
    lodgingCents,
    extraGuests,
    extraGuestCents,
    cleaningCents: option.cleaningCents,
    taxCents,
    stateFeeCents,
    totalCents,
    depositCents,
    balanceCents: totalCents - depositCents,
    balanceDue: addDays(start, -BALANCE_DUE_DAYS_BEFORE),
    meetsMinimum: nights >= MIN_NIGHTS,
  };
}

export function dollars(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}
