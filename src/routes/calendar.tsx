import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, format, parseISO } from "date-fns";
import { toast } from "sonner";
import { EyeOff, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { db, must, errorMessage, type ItineraryEntry } from "@/lib/db";
import { NoEventYet, RetreatPageHeader, useCurrentEvent } from "@/components/event-context";
import { Field } from "@/routes/guests";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Retreat Calendar — Trembly Bald" },
      { name: "description", content: "Your retreat schedule, day by day." },
    ],
  }),
  component: CalendarPage,
});

const KIND_LABEL: Record<ItineraryEntry["kind"], string> = {
  arrival: "Arrival",
  departure: "Departure",
  meal: "Meal",
  session: "Session",
  activity: "Activity",
  free: "Free time",
  other: "Other",
};

type Draft = Partial<ItineraryEntry> & { day: string; title: string };

function timeLabel(t: string | null): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const d = new Date(2000, 0, 1, h ?? 0, m ?? 0);
  return format(d, "h:mm a");
}

function CalendarPage() {
  const { event, events, isLoading, select } = useCurrentEvent();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const key = ["itinerary", event?.id];

  const { data: entries = [] } = useQuery({
    queryKey: key,
    enabled: !!event,
    queryFn: () =>
      must<ItineraryEntry[]>(
        db
          .from("itinerary_entries")
          .select("*")
          .eq("event_id", event!.id)
          .order("day")
          .order("start_time", { nullsFirst: true }),
      ),
  });

  const days = useMemo(() => {
    const set = new Set(entries.map((e) => e.day));
    if (event?.arrival_date && event.departure_date) {
      const start = parseISO(event.arrival_date);
      const end = parseISO(event.departure_date);
      for (let d = start; d <= end && set.size < 60; d = addDays(d, 1)) set.add(format(d, "yyyy-MM-dd"));
    }
    return [...set].sort();
  }, [entries, event]);

  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const onError = (e: unknown) => toast.error(errorMessage(e));

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const row = {
        day: d.day,
        title: d.title.trim(),
        kind: d.kind ?? "session",
        start_time: d.start_time || null,
        end_time: d.end_time || null,
        location: d.location || null,
        notes: d.notes || null,
        visible_to_guests: d.visible_to_guests ?? true,
      };
      if (d.id) await must(db.from("itinerary_entries").update(row).eq("id", d.id).select("id"));
      else await must(db.from("itinerary_entries").insert({ ...row, event_id: event!.id }).select("id"));
    },
    onSuccess: () => {
      setDraft(null);
      void refresh();
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await must(db.from("itinerary_entries").delete().eq("id", id).select("id"));
    },
    onSuccess: () => void refresh(),
    onError,
  });

  const starter = useMutation({
    mutationFn: async () => {
      if (!event?.arrival_date || !event.departure_date) throw new Error("Your retreat dates are not set yet.");
      const rows: Omit<ItineraryEntry, "id">[] = [];
      const add = (day: string, start: string, end: string | null, title: string, kind: ItineraryEntry["kind"]) =>
        rows.push({ event_id: event.id, day, start_time: start, end_time: end, title, kind, location: null, notes: null, visible_to_guests: true });
      days.forEach((day, i) => {
        const first = i === 0;
        const last = i === days.length - 1;
        if (first) {
          add(day, "16:00", "18:00", "Arrival and check-in", "arrival");
          add(day, "18:30", "19:30", "Welcome dinner", "meal");
          add(day, "19:45", "20:45", "Opening circle", "session");
        } else if (last) {
          add(day, "08:00", "09:00", "Breakfast", "meal");
          add(day, "09:15", "10:15", "Closing session", "session");
          add(day, "11:00", null, "Check-out", "departure");
        } else {
          add(day, "08:00", "09:00", "Breakfast", "meal");
          add(day, "09:30", "12:00", "Morning session", "session");
          add(day, "12:30", "13:30", "Lunch", "meal");
          add(day, "14:00", "16:30", "Afternoon activity", "activity");
          add(day, "16:30", "18:00", "Free time", "free");
          add(day, "18:30", "19:30", "Dinner", "meal");
        }
      });
      await must(db.from("itinerary_entries").insert(rows).select("id"));
    },
    onSuccess: () => void refresh(),
    onError,
  });

  if (isLoading) return null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <RetreatPageHeader
        title="Retreat Calendar"
        intro="Your schedule, day by day. Add meals, sessions and free time so your guests and the Trembly Bald team know the plan."
        events={events}
        event={event}
        onSelect={select}
        actions={
          event && (
            <>
              <Button variant="outline" onClick={() => window.print()} disabled={entries.length === 0}>
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>
              <Button onClick={() => setDraft({ day: days[0] ?? format(new Date(), "yyyy-MM-dd"), title: "" })}>
                <Plus className="mr-2 h-4 w-4" />
                Add to schedule
              </Button>
            </>
          )
        }
      />

      {!event ? (
        <NoEventYet />
      ) : (
        <>
          {entries.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <h2 className="font-display text-xl">Start with a sample day plan</h2>
                <p className="max-w-md text-sm text-muted-foreground">
                  We can lay out arrival, meals, sessions and check-out across your dates. Change
                  or delete anything afterwards.
                </p>
                <Button onClick={() => starter.mutate()} disabled={starter.isPending}>
                  Fill in a starter schedule
                </Button>
              </CardContent>
            </Card>
          )}

          {days.map((day, i) => {
            const items = entries.filter((e) => e.day === day);
            return (
              <Card key={day}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="font-display text-lg">
                    Day {i + 1} · {format(parseISO(day), "EEEE, MMMM d")}
                  </CardTitle>
                  <Button size="sm" variant="ghost" className="print:hidden" onClick={() => setDraft({ day, title: "" })}>
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add
                  </Button>
                </CardHeader>
                <CardContent>
                  {items.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nothing planned yet.</p>
                  ) : (
                    <ul className="divide-y divide-border/60">
                      {items.map((e) => (
                        <li key={e.id} className="flex flex-wrap items-start gap-3 py-2.5">
                          <p className="w-36 shrink-0 text-sm tabular-nums text-muted-foreground">
                            {timeLabel(e.start_time) || "Any time"}
                            {e.end_time && ` – ${timeLabel(e.end_time)}`}
                          </p>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">
                              {e.title}{" "}
                              <Badge variant="outline" className="ml-1 align-middle">{KIND_LABEL[e.kind]}</Badge>
                              {!e.visible_to_guests && (
                                <Badge variant="secondary" className="ml-1 align-middle">
                                  <EyeOff className="mr-1 h-3 w-3" />
                                  Team only
                                </Badge>
                              )}
                            </p>
                            {(e.location || e.notes) && (
                              <p className="text-sm text-muted-foreground">
                                {[e.location, e.notes].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </div>
                          <div className="print:hidden">
                            <Button size="sm" variant="ghost" aria-label={`Edit ${e.title}`} onClick={() => setDraft({ ...e })}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="ghost" aria-label={`Delete ${e.title}`} onClick={() => remove.mutate(e.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </>
      )}

      {draft && (
        <Dialog open onOpenChange={(o) => !o && setDraft(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{draft.id ? "Edit schedule item" : "Add to schedule"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="What is happening?" id="it-title">
                  <Input id="it-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                </Field>
              </div>
              <Field label="Day" id="it-day">
                <Input id="it-day" type="date" value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value })} />
              </Field>
              <Field label="Type" id="it-kind">
                <Select value={draft.kind ?? "session"} onValueChange={(v) => setDraft({ ...draft, kind: v as ItineraryEntry["kind"] })}>
                  <SelectTrigger id="it-kind"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(KIND_LABEL).map(([k, label]) => (
                      <SelectItem key={k} value={k}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Starts" id="it-start">
                <Input id="it-start" type="time" value={draft.start_time?.slice(0, 5) ?? ""} onChange={(e) => setDraft({ ...draft, start_time: e.target.value || null })} />
              </Field>
              <Field label="Ends" id="it-end">
                <Input id="it-end" type="time" value={draft.end_time?.slice(0, 5) ?? ""} onChange={(e) => setDraft({ ...draft, end_time: e.target.value || null })} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Where" id="it-loc">
                  <Input id="it-loc" value={draft.location ?? ""} placeholder="The Lodge, The Chapel, fire pit..." onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Notes" id="it-notes">
                  <Textarea id="it-notes" rows={2} value={draft.notes ?? ""} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
                </Field>
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <Switch id="it-vis" checked={draft.visible_to_guests ?? true} onCheckedChange={(v) => setDraft({ ...draft, visible_to_guests: v })} />
                <Label htmlFor="it-vis">Include on the guest schedule</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
              <Button onClick={() => save.mutate(draft)} disabled={save.isPending || !draft.title.trim() || !draft.day}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
