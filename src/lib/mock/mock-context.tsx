// Staff Preview state. In-memory only: no database, CRM, payment, email, SMS, or account calls.
// The provider sits in the /mock layout route, so edits survive navigation between Staff Preview
// pages. The sample quote (campus, Opening Retreat Host Discount, arrival and departure dates,
// caterer/experience/message/guest edits) is mirrored to sessionStorage under a mock-only key so it
// survives preview iframe reloads in the same tab. Storage holds demo values only: no privileges,
// no auth, no real records.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  cloneState,
  DEFAULT_ARRIVAL_DATE,
  DEFAULT_DEPARTURE_DATE,
  SEED_GUESTS,
  type CampusId,
  type ItineraryBlock,
  type MockGuest,
  type MockState,
  type PersonaId,
  type TaskStatus,
} from "./fixtures";
import { generateItinerary, regenerateItinerary, validateDates } from "./mock-calc";

export const MOCK_QUOTE_STORAGE_KEY = "trembly-mock-quote-v4";

interface ComposeTarget {
  threadId: string;
  prefill: string;
}

interface StoredQuote {
  campusId: CampusId;
  openingDiscountApplied: boolean;
  doubleOccupancy: boolean;
  arrivalDate: string;
  departureDate: string;
  preferredCatererId: string | null;
  selectedExperiences: string[];
  messages: Record<string, string[]>;
  guests: MockGuest[];
}

// Saved quotes from the earlier two-option version map onto the matching venue options.
function normalizeCampusId(raw: unknown): CampusId | null {
  if (raw === "full") return "exclusive";
  if (raw === "half") return "cabin";
  if (raw === "exclusive" || raw === "cabin" || raw === "lodge") return raw;
  return null;
}

function parseGuests(raw: unknown): MockGuest[] | null {
  if (!Array.isArray(raw)) return null;
  const guests: MockGuest[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const r = item as Record<string, unknown>;
    if (typeof r["id"] !== "string" || typeof r["name"] !== "string") return null;
    guests.push({
      id: r["id"],
      name: r["name"],
      room: typeof r["room"] === "string" ? r["room"] : null,
      waiverComplete: r["waiverComplete"] === true,
    });
  }
  return guests;
}

function readStoredQuote(): StoredQuote | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.sessionStorage.getItem(MOCK_QUOTE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    const campusId = normalizeCampusId(record["campusId"]);
    if (!campusId) return null;
    const arrivalDate = record["arrivalDate"];
    const departureDate = record["departureDate"];
    if (typeof arrivalDate !== "string" || typeof departureDate !== "string") return null;
    if (!validateDates(arrivalDate, departureDate).valid) return null;
    const messages = record["messages"];
    const selectedExperiences = record["selectedExperiences"];
    const guests = parseGuests(record["guests"]);
    return {
      campusId,
      openingDiscountApplied: record["openingDiscountApplied"] !== false,
      doubleOccupancy: record["doubleOccupancy"] === true,
      arrivalDate,
      departureDate,
      preferredCatererId:
        typeof record["preferredCatererId"] === "string" ? record["preferredCatererId"] : null,
      selectedExperiences:
        Array.isArray(selectedExperiences) &&
        selectedExperiences.every((x) => typeof x === "string")
          ? (selectedExperiences as string[])
          : [],
      messages:
        messages && typeof messages === "object" && !Array.isArray(messages)
          ? (messages as Record<string, string[]>)
          : {},
      guests: guests ?? SEED_GUESTS,
    };
  } catch {
    return null;
  }
}

function guestsAreDefault(guests: MockGuest[]): boolean {
  return JSON.stringify(guests) === JSON.stringify(SEED_GUESTS);
}

function writeStoredQuote(quote: StoredQuote): void {
  try {
    if (typeof window === "undefined") return;
    const isDefault =
      quote.campusId === "exclusive" &&
      quote.openingDiscountApplied &&
      !quote.doubleOccupancy &&
      quote.arrivalDate === DEFAULT_ARRIVAL_DATE &&
      quote.departureDate === DEFAULT_DEPARTURE_DATE &&
      quote.preferredCatererId === "cat-hearth" &&
      quote.selectedExperiences.length === 1 &&
      quote.selectedExperiences[0] === "exp-yoga" &&
      Object.keys(quote.messages).length === 0 &&
      guestsAreDefault(quote.guests);
    if (isDefault) window.sessionStorage.removeItem(MOCK_QUOTE_STORAGE_KEY);
    else window.sessionStorage.setItem(MOCK_QUOTE_STORAGE_KEY, JSON.stringify(quote));
  } catch {
    // Storage unavailable: the quote simply stays in memory for this page load.
  }
}

function clearStoredQuote(): void {
  try {
    if (typeof window === "undefined") return;
    window.sessionStorage.removeItem(MOCK_QUOTE_STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing persisted to clear.
  }
}

interface MockContextValue {
  state: MockState;
  persona: PersonaId | null;
  setPersona: (p: PersonaId | null) => void;
  setHeadcount: (n: number) => void;
  setCampusId: (id: CampusId) => void;
  setOpeningDiscountApplied: (applied: boolean) => void;
  setDoubleOccupancy: (on: boolean) => void;
  setDates: (arrival: string, departure: string) => void;
  setPreferredCatererId: (id: string | null) => void;
  toggleExperience: (id: string) => void;
  sendMessage: (threadId: string, text: string) => void;
  composeTarget: ComposeTarget | null;
  setComposeTarget: (t: ComposeTarget | null) => void;
  addGuest: (name: string, room: string | null) => void;
  assignRoom: (guestId: string, room: string | null) => void;
  setWaiver: (guestId: string, complete: boolean) => void;
  removeGuest: (guestId: string) => void;
  updateBlock: (
    id: string,
    patch: Partial<Pick<ItineraryBlock, "label" | "start_min" | "end_min">>,
  ) => void;
  addBlock: (block: ItineraryBlock) => void;
  removeBlock: (id: string) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  reset: () => void;
}

const MockContext = createContext<MockContextValue | null>(null);

const MAX_SAMPLE_HEADCOUNT = 60;

export function MockProvider({ children }: { children: ReactNode }) {
  // Initial state is always the seed so server render and first client render match.
  const [state, setState] = useState<MockState>(cloneState);
  const [persona, setPersona] = useState<PersonaId | null>(null);
  const [composeTarget, setComposeTarget] = useState<ComposeTarget | null>(null);
  const [quoteReady, setQuoteReady] = useState(false);

  // Restore the shared sample quote after mount, never during render.
  useEffect(() => {
    const stored = readStoredQuote();
    if (stored) {
      setState((prev) => ({
        ...prev,
        campusId: stored.campusId,
        openingDiscountApplied: stored.openingDiscountApplied,
        doubleOccupancy: stored.doubleOccupancy,
        arrivalDate: stored.arrivalDate,
        departureDate: stored.departureDate,
        itinerary: generateItinerary(stored.arrivalDate, stored.departureDate),
        preferredCatererId: stored.preferredCatererId,
        selectedExperiences: stored.selectedExperiences,
        messages: stored.messages,
        guests: stored.guests,
      }));
    }
    setQuoteReady(true);
  }, []);

  // Mirror the shared quote values, and only after the restore step has run, so the seed
  // values never overwrite a stored quote before it is read.
  useEffect(() => {
    if (!quoteReady) return;
    writeStoredQuote({
      campusId: state.campusId,
      openingDiscountApplied: state.openingDiscountApplied,
      doubleOccupancy: state.doubleOccupancy,
      arrivalDate: state.arrivalDate,
      departureDate: state.departureDate,
      preferredCatererId: state.preferredCatererId,
      selectedExperiences: state.selectedExperiences,
      messages: state.messages,
      guests: state.guests,
    });
  }, [
    quoteReady,
    state.campusId,
    state.openingDiscountApplied,
    state.doubleOccupancy,
    state.arrivalDate,
    state.departureDate,
    state.preferredCatererId,
    state.selectedExperiences,
    state.messages,
    state.guests,
  ]);

  const value = useMemo<MockContextValue>(
    () => ({
      state,
      persona,
      setPersona,
      setHeadcount: (n) =>
        setState((prev) => ({
          ...prev,
          headcount: Math.min(
            Math.max(0, Math.round(Number.isFinite(n) ? n : 0)),
            MAX_SAMPLE_HEADCOUNT,
          ),
        })),
      // The opening discount is independent of campus: switching campus keeps it as set.
      setCampusId: (id) => setState((prev) => ({ ...prev, campusId: id })),
      setOpeningDiscountApplied: (applied) =>
        setState((prev) => ({ ...prev, openingDiscountApplied: applied })),
      setDoubleOccupancy: (on) => setState((prev) => ({ ...prev, doubleOccupancy: on })),
      setDates: (arrival, departure) =>
        setState((prev) => ({
          ...prev,
          arrivalDate: arrival,
          departureDate: departure,
          itinerary: regenerateItinerary(prev.itinerary, arrival, departure),
        })),
      setPreferredCatererId: (id) => setState((prev) => ({ ...prev, preferredCatererId: id })),
      toggleExperience: (id) =>
        setState((prev) => ({
          ...prev,
          selectedExperiences: prev.selectedExperiences.includes(id)
            ? prev.selectedExperiences.filter((e) => e !== id)
            : [...prev.selectedExperiences, id],
        })),
      sendMessage: (threadId, text) =>
        setState((prev) => ({
          ...prev,
          messages: {
            ...prev.messages,
            [threadId]: [...(prev.messages[threadId] ?? []), text],
          },
        })),
      composeTarget,
      setComposeTarget,
      addGuest: (name, room) =>
        setState((prev) => ({
          ...prev,
          guests: [
            ...prev.guests,
            {
              id: `guest-new-${Date.now()}`,
              name,
              room,
              waiverComplete: false,
            },
          ],
        })),
      assignRoom: (guestId, room) =>
        setState((prev) => ({
          ...prev,
          guests: prev.guests.map((g) => (g.id === guestId ? { ...g, room } : g)),
        })),
      setWaiver: (guestId, complete) =>
        setState((prev) => ({
          ...prev,
          guests: prev.guests.map((g) =>
            g.id === guestId ? { ...g, waiverComplete: complete } : g,
          ),
        })),
      removeGuest: (guestId) =>
        setState((prev) => ({
          ...prev,
          guests: prev.guests.filter((g) => g.id !== guestId),
        })),
      updateBlock: (id, patch) =>
        setState((prev) => ({
          ...prev,
          itinerary: prev.itinerary.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        })),
      addBlock: (block) => setState((prev) => ({ ...prev, itinerary: [...prev.itinerary, block] })),
      removeBlock: (id) =>
        setState((prev) => ({ ...prev, itinerary: prev.itinerary.filter((b) => b.id !== id) })),
      setTaskStatus: (id, status) =>
        setState((prev) => ({ ...prev, taskStatuses: { ...prev.taskStatuses, [id]: status } })),
      reset: () => {
        clearStoredQuote();
        setComposeTarget(null);
        setState(cloneState());
      },
    }),
    [state, persona, composeTarget],
  );

  return <MockContext.Provider value={value}>{children}</MockContext.Provider>;
}

export function useMock(): MockContextValue {
  const ctx = useContext(MockContext);
  if (!ctx) throw new Error("useMock must be used within MockProvider");
  return ctx;
}
