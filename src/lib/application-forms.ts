// The questions on the vendor and co-host applications.
// Adding, removing or rewording a question is a change to this file only: the wizard,
// the review step and the admin review screen all read from here.
import type { ApplicationKind, FormData } from "@/lib/db";

export type FieldType =
  | "text"
  | "email"
  | "tel"
  | "url"
  | "textarea"
  | "number"
  | "date"
  | "select"
  | "multi"
  | "checkbox"
  | "services"
  | "photo"
  | "photos"
  | "documents";

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  help?: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  /** Shown only to the applicant and the Trembly Bald team, never in the directory. */
  private?: boolean;
  showIf?: (data: FormData) => boolean;
  wide?: boolean;
}

export interface FormStep {
  title: string;
  intro: string;
  fields: FormField[];
}

export const VENDOR_CATEGORIES = [
  "Catering",
  "Private Chef",
  "Yoga & Movement",
  "Massage & Bodywork",
  "Sound Healing & Meditation",
  "Wellness & Coaching",
  "Photography & Video",
  "Transportation",
  "Outdoor Guide & Excursions",
  "Event Rentals",
  "Florals & Decor",
  "Music & Entertainment",
  "Cleaning & Turnover",
  "Other",
];

export const DIETS = ["Vegetarian", "Vegan", "Gluten free", "Dairy free", "Nut free", "Kosher style", "Halal"];

const isCaterer = (d: FormData) => {
  const cats = Array.isArray(d["categories"]) ? (d["categories"] as string[]) : [];
  const all = [d["primary_category"], ...cats];
  return all.includes("Catering") || all.includes("Private Chef");
};

export const VENDOR_STEPS: FormStep[] = [
  {
    title: "You and your business",
    intro: "How we reach you. Your email, phone and address stay private until you accept a host's request.",
    fields: [
      { key: "business_name", label: "Business name", type: "text", required: true },
      { key: "contact_name", label: "Your name", type: "text", required: true },
      { key: "email", label: "Business email", type: "email", required: true, private: true },
      { key: "phone", label: "Mobile phone", type: "tel", required: true, private: true },
      { key: "address", label: "Business address", type: "text", private: true, wide: true },
      { key: "website", label: "Website", type: "url", placeholder: "https://" },
      { key: "instagram", label: "Instagram", type: "text", placeholder: "@yourhandle" },
      { key: "facebook", label: "Facebook page", type: "url", placeholder: "https://" },
    ],
  },
  {
    title: "What you do",
    intro: "Pick the one category hosts should find you under first, then any others that fit.",
    fields: [
      { key: "primary_category", label: "Main category", type: "select", options: VENDOR_CATEGORIES, required: true },
      { key: "categories", label: "Other categories", type: "multi", options: VENDOR_CATEGORIES, wide: true },
      { key: "years_in_business", label: "Years in business", type: "number" },
      { key: "certifications", label: "Licenses, certifications or training", type: "textarea", private: true, wide: true, help: "For our review. Not shown to hosts." },
    ],
  },
  {
    title: "Your story",
    intro: "This is what a host reads when deciding who to contact. Write it the way you would say it.",
    fields: [
      { key: "short_bio", label: "One-line description", type: "text", required: true, wide: true, placeholder: "Farm-to-table catering for groups of 10 to 60", help: "Shown on your card in the directory." },
      { key: "bio", label: "About you", type: "textarea", wide: true },
      { key: "history", label: "Experience with retreats or group events", type: "textarea", wide: true },
      { key: "mission", label: "What matters most in how you work", type: "textarea", wide: true },
    ],
  },
  {
    title: "Services and pricing",
    intro: "List what a host can book. Starting prices are fine. Hosts see these to estimate their budget.",
    fields: [
      { key: "services", label: "Services", type: "services", wide: true },
      { key: "rate_notes", label: "Anything else about pricing", type: "textarea", wide: true, placeholder: "Minimums, deposits, group discounts..." },
      { key: "meal_pricing", label: "Per-person meal pricing", type: "textarea", wide: true, showIf: isCaterer, placeholder: "Breakfast $18, lunch $24, dinner $38 per person" },
      { key: "menus", label: "Sample menus", type: "textarea", wide: true, showIf: isCaterer },
      { key: "diets", label: "Diets you can cook for", type: "multi", options: DIETS, wide: true, showIf: isCaterer },
      { key: "staffing", label: "Staffing and service style", type: "textarea", wide: true, showIf: isCaterer, placeholder: "Buffet, family style, plated. How many staff you bring." },
    ],
  },
  {
    title: "Photos",
    intro: "A profile photo or logo, and up to six photos of your work.",
    fields: [
      { key: "photo_url", label: "Profile photo or logo", type: "photo", wide: true },
      { key: "portfolio", label: "Photos of your work", type: "photos", wide: true },
    ],
  },
  {
    title: "Logistics",
    intro: "Trembly Bald is in Toccoa, Georgia, under two hours from Atlanta.",
    fields: [
      { key: "service_area", label: "Where you are based", type: "text", required: true, placeholder: "Toccoa, GA" },
      { key: "travel_radius_miles", label: "How far you travel (miles)", type: "number" },
      { key: "travel_fee", label: "Travel fee", type: "text", placeholder: "None within 30 miles, then $1 per mile" },
      { key: "notice_days", label: "Notice you need (days)", type: "number" },
      { key: "group_size_min", label: "Smallest group", type: "number" },
      { key: "group_size_max", label: "Largest group", type: "number" },
      { key: "availability", label: "When you are usually available", type: "textarea", wide: true, placeholder: "Weekends, weekdays, seasons you are closed..." },
      { key: "equipment_notes", label: "What you bring, and what you need on site", type: "textarea", wide: true },
    ],
  },
  {
    title: "Insurance and documents",
    intro: "For our review only. Nothing on this step is shown to hosts.",
    fields: [
      { key: "has_insurance", label: "I carry general liability insurance", type: "checkbox", private: true, wide: true },
      { key: "insurance_carrier", label: "Insurance carrier", type: "text", private: true },
      { key: "insurance_expires_on", label: "Policy expires", type: "date", private: true },
      { key: "license_number", label: "Business or professional license number", type: "text", private: true },
      { key: "documents", label: "Upload your certificate of insurance and any licenses", type: "documents", private: true, wide: true },
      { key: "agree_rules", label: "I will follow the Trembly Bald property rules and treat every guest with respect", type: "checkbox", private: true, required: true, wide: true },
      { key: "agree_no_solicit", label: "I will not ask hosts or guests met through Trembly Bald to book me off-property without telling the team", type: "checkbox", private: true, required: true, wide: true },
    ],
  },
];

export const COHOST_THEMES = [
  "Wellness", "Yoga", "Faith & Spiritual", "Leadership", "Couples", "Women's", "Men's",
  "Creative & Writing", "Business & Mastermind", "Recovery & Healing", "Outdoor Adventure", "Family",
];

export const COLLAB_PREFERENCES = [
  "Co-lead a retreat together",
  "Guest facilitator for a session",
  "Share audiences and promote together",
  "Split revenue",
  "Flat fee",
  "Mentor a first-time host",
];

export const COHOST_STEPS: FormStep[] = [
  {
    title: "About you",
    intro: "Your contact details stay private until you accept a request.",
    fields: [
      { key: "contact_name", label: "Your name", type: "text", required: true },
      { key: "business_name", label: "Brand or business name", type: "text" },
      { key: "email", label: "Email", type: "email", required: true, private: true },
      { key: "phone", label: "Mobile phone", type: "tel", required: true, private: true },
      { key: "location", label: "Where you are based", type: "text", required: true, placeholder: "Atlanta, GA" },
      { key: "website", label: "Website", type: "url", placeholder: "https://" },
      { key: "instagram", label: "Instagram", type: "text", placeholder: "@yourhandle" },
    ],
  },
  {
    title: "Your retreat experience",
    intro: "New to hosting is welcome. Tell us where you are.",
    fields: [
      { key: "retreat_experience_years", label: "Years leading retreats or groups", type: "number" },
      { key: "group_size_range", label: "Group size you like to lead", type: "select", options: ["Under 10", "10 to 20", "20 to 31", "31 to 62"] },
      { key: "retreat_themes", label: "Themes you lead", type: "multi", options: COHOST_THEMES, wide: true },
      { key: "specialties", label: "What you teach or facilitate", type: "textarea", wide: true },
      { key: "languages", label: "Languages", type: "text" },
    ],
  },
  {
    title: "Your profile",
    intro: "What other hosts read when they are looking for someone to work with.",
    fields: [
      { key: "short_bio", label: "One-line description", type: "text", required: true, wide: true, placeholder: "Breathwork facilitator leading small women's retreats" },
      { key: "bio", label: "About you", type: "textarea", wide: true },
      { key: "photo_url", label: "Profile photo", type: "photo", wide: true },
    ],
  },
  {
    title: "How you like to work together",
    intro: "So the right requests reach you.",
    fields: [
      { key: "collaboration_preferences", label: "Open to", type: "multi", options: COLLAB_PREFERENCES, wide: true },
      { key: "availability", label: "When you are usually available", type: "textarea", wide: true },
      { key: "rate_notes", label: "Your usual rate or split", type: "textarea", wide: true },
      { key: "agree_rules", label: "I will follow the Trembly Bald property rules and treat every guest with respect", type: "checkbox", private: true, required: true, wide: true },
    ],
  },
];

export function stepsFor(kind: ApplicationKind): FormStep[] {
  return kind === "vendor" ? VENDOR_STEPS : COHOST_STEPS;
}

export function visibleFields(step: FormStep, data: FormData): FormField[] {
  return step.fields.filter((f) => !f.showIf || f.showIf(data));
}

export function isFilled(field: FormField, data: FormData): boolean {
  const v = data[field.key];
  if (field.type === "checkbox") return v === true;
  if (Array.isArray(v)) return v.length > 0;
  return v != null && String(v).trim() !== "";
}

/** Required questions still unanswered, as "Step title: question" strings. */
export function missingRequired(kind: ApplicationKind, data: FormData): string[] {
  const out: string[] = [];
  for (const step of stepsFor(kind)) {
    for (const f of visibleFields(step, data)) {
      if (f.required && !isFilled(f, data)) out.push(`${step.title}: ${f.label}`);
    }
  }
  return out;
}

export interface ServiceLine {
  name: string;
  price: string;
  unit: string;
  description: string;
}

export function serviceLines(data: FormData | null | undefined): ServiceLine[] {
  const raw = data?.["services"];
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is { [k: string]: string } => !!r && typeof r === "object" && !Array.isArray(r))
    .map((r) => ({
      name: String(r["name"] ?? ""),
      price: String(r["price"] ?? ""),
      unit: String(r["unit"] ?? ""),
      description: String(r["description"] ?? ""),
    }));
}

export function stringList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

export const STATUS_COPY: Record<string, { label: string; body: string }> = {
  draft: { label: "Not sent yet", body: "Your answers save as you go. Send it when you are ready." },
  submitted: { label: "Sent", body: "The Trembly Bald team has your application and will review it soon." },
  under_review: { label: "Being reviewed", body: "The team is looking at your application now." },
  changes_requested: { label: "Changes needed", body: "The team asked for a few changes. Update your answers and send it again." },
  approved: { label: "Approved", body: "You are in the directory. Edits you make here go to the team before your listing changes." },
  declined: { label: "Not approved", body: "The team was not able to approve this application." },
  suspended: { label: "Paused", body: "Your listing is paused. Contact the Trembly Bald team." },
};
