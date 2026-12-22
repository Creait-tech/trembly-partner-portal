// Experience pricing for the Mock Host preview. Pure, deterministic, integer-cent math.
// Each experience is billed by its own rule:
//   per_person        → sample rate × paying guests (minimum applies, e.g. kayaking, Reiki, massage)
//   per_group_session → sample rate × sessions, ONE charge for the whole group (e.g. yoga)
// Quote-only experiences (sampleRateCents null) show "Request a quote" and are never assumed $0.
// Sample estimates only. No database, CRM, payment, email, SMS, or account access.
import { formatCents } from "@/lib/calculations";
import { EXPERIENCES, type ExperienceBilling, type ExperienceOption } from "./catalogs";

export interface ExperienceCostLine {
  id: string;
  name: string;
  billing: ExperienceBilling;
  basis: string; // how the line was calculated, shown to the host
  cents: number | null; // null = Request a quote (excluded from totals, never $0)
}

export function billingWord(billing: ExperienceBilling): string {
  return billing === "per_person" ? "per person" : "per group session";
}

// Host-facing price label for an experience card or row.
export function experiencePricingLabel(exp: ExperienceOption): string {
  const basis = billingWord(exp.billing);
  if (exp.sampleRateCents === null) return `Request a quote · ${basis}`;
  const min = exp.minimumCents ? `, ${formatCents(exp.minimumCents)} minimum` : "";
  return `Sample ${formatCents(exp.sampleRateCents)} ${basis}${min}`;
}

// Prices each SELECTED experience using its own billing rule. Guests drive per-person lines;
// sessions drive per-group-session lines (the sample uses one session by default).
export function experienceCostLines(
  selectedIds: string[],
  guests: number,
  sessions = 1,
): ExperienceCostLine[] {
  const lines: ExperienceCostLine[] = [];
  for (const exp of EXPERIENCES) {
    if (!selectedIds.includes(exp.id)) continue;
    const base = { id: exp.id, name: exp.name, billing: exp.billing };
    if (exp.sampleRateCents === null) {
      lines.push({ ...base, basis: `Request a quote · ${billingWord(exp.billing)}`, cents: null });
      continue;
    }
    const rate = exp.sampleRateCents;
    if (exp.billing === "per_person") {
      const n = Math.max(Math.round(guests), 0);
      const min = exp.minimumCents ?? 0;
      const minNote = min > 0 ? ` (${formatCents(min)} minimum)` : "";
      lines.push({
        ...base,
        basis: `${n} guest${n === 1 ? "" : "s"} × ${formatCents(rate)}${minNote}`,
        cents: Math.max(n * rate, min),
      });
    } else {
      const n = Math.max(Math.round(sessions), 0);
      lines.push({
        ...base,
        basis: `${n} group session${n === 1 ? "" : "s"} × ${formatCents(rate)}`,
        cents: n * rate,
      });
    }
  }
  return lines;
}

export function experiencesTotalCents(lines: ExperienceCostLine[]): number {
  return lines.reduce((sum, l) => sum + (l.cents ?? 0), 0);
}

export function countUnpricedExperiences(lines: ExperienceCostLine[]): number {
  return lines.filter((l) => l.cents === null).length;
}
