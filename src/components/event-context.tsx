// Which retreat is this person working on?
// Most hosts have exactly one retreat, so it is picked automatically. Staff and repeat
// hosts get a small picker. The choice is remembered on this device only.
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { CalendarDays, Sparkles } from "lucide-react";
import { db, must, type RetreatEvent } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STORAGE_KEY = "trembly-current-event";

export function formatDateRange(arrival: string | null, departure: string | null): string {
  if (!arrival || !departure) return "Dates to be confirmed";
  const a = parseISO(arrival);
  const d = parseISO(departure);
  return `${format(a, "MMM d")} – ${format(d, "MMM d, yyyy")}`;
}

export function useMyEvents() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-events", user?.id],
    enabled: !!user,
    queryFn: () =>
      must<RetreatEvent[]>(
        db.from("retreat_events").select("*").order("arrival_date", { ascending: true }),
      ),
    staleTime: 30_000,
  });
}

export function useCurrentEvent() {
  const { data: events, isLoading, error } = useMyEvents();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSelectedId(window.localStorage.getItem(STORAGE_KEY));
  }, []);

  const list = events ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = list.find((e) => (e.departure_date ?? "9999") >= today);
  const event = list.find((e) => e.id === selectedId) ?? upcoming ?? list[0] ?? null;

  function select(id: string) {
    setSelectedId(id);
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, id);
  }

  return { event, events: list, isLoading, error, select };
}

export function EventPicker({
  events,
  event,
  onSelect,
}: {
  events: RetreatEvent[];
  event: RetreatEvent | null;
  onSelect: (id: string) => void;
}) {
  if (!event) return null;
  if (events.length < 2) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarDays className="h-4 w-4" />
        {event.name} · {formatDateRange(event.arrival_date, event.departure_date)}
      </p>
    );
  }
  return (
    <Select value={event.id} onValueChange={onSelect}>
      <SelectTrigger className="w-full sm:w-80" aria-label="Choose a retreat">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {events.map((e) => (
          <SelectItem key={e.id} value={e.id}>
            {e.name} · {formatDateRange(e.arrival_date, e.departure_date)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Shown on retreat pages when the person has no retreat workspace yet. */
export function NoEventYet() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
        <Sparkles className="h-9 w-9 text-accent" />
        <h2 className="font-display text-xl">No retreat workspace yet</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Once your booking is confirmed, the Trembly Bald team opens your retreat here and
          everything on this page unlocks. If you have already booked, sign in with the email your
          invite was sent to.
        </p>
      </CardContent>
    </Card>
  );
}

/** Page header shared by the retreat screens: title, one-line intro, retreat picker. */
export function RetreatPageHeader({
  title,
  intro,
  events,
  event,
  onSelect,
  actions,
}: {
  title: string;
  intro: string;
  events: RetreatEvent[];
  event: RetreatEvent | null;
  onSelect: (id: string) => void;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">{title}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{intro}</p>
        <EventPicker events={events} event={event} onSelect={onSelect} />
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
