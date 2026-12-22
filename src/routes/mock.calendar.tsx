import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useMock } from "@/lib/mock/mock-context";
import { formatMin, type ItineraryBlock } from "@/lib/mock/fixtures";
import { blockConflicts, dayLabels, formatDateRange, fridayDayNumber } from "@/lib/mock/mock-calc";

export const Route = createFileRoute("/mock/calendar")({
  head: () => ({
    meta: [
      { title: "Retreat Calendar — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Sample itinerary for The Reset Retreat, a fictional preview.",
      },
      { property: "og:title", content: "Retreat Calendar — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample itinerary for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockCalendarPage,
});

function MockCalendarPage() {
  return (
    <HostChrome>
      <CalendarContent />
    </HostChrome>
  );
}

const CUSTOM_PREFIX = "it-custom-";

function toClock(min: number): string {
  const h = Math.floor(min / 60)
    .toString()
    .padStart(2, "0");
  const m = (min % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

function fromClock(value: string): number {
  const [h, m] = value.split(":").map((x) => Number(x));
  return (h ?? 0) * 60 + (m ?? 0);
}

interface Draft {
  mode: "edit" | "new";
  block: ItineraryBlock;
}

function CalendarContent() {
  const { state, updateBlock, addBlock, removeBlock } = useMock();
  const [draft, setDraft] = useState<Draft | null>(null);

  const labels = dayLabels(state.arrivalDate, state.departureDate);
  const fridayDay = fridayDayNumber(state.arrivalDate, state.departureDate);
  const draftIssues = draft ? blockConflicts(draft.block, state.itinerary) : [];

  function openEdit(block: ItineraryBlock) {
    setDraft({ mode: "edit", block: { ...block } });
  }

  function openNewFriday() {
    if (!fridayDay) return;
    setDraft({
      mode: "new",
      block: {
        id: `${CUSTOM_PREFIX}${Date.now()}`,
        day: fridayDay,
        type: "activity",
        label: "Friday workshop",
        start_min: 840,
        end_min: 900,
        editable: true,
      },
    });
  }

  function save() {
    if (!draft || draftIssues.length > 0) return;
    if (draft.mode === "edit") {
      updateBlock(draft.block.id, {
        label: draft.block.label,
        start_min: draft.block.start_min,
        end_min: draft.block.end_min,
      });
    } else {
      addBlock(draft.block);
    }
    setDraft(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Retreat Calendar</h1>
          <p className="text-sm text-muted-foreground">
            {formatDateRange(state.arrivalDate, state.departureDate)} · {labels.length} days. Meals
            are protected: an activity cannot overlap a meal.
          </p>
        </div>
        <Button onClick={openNewFriday} disabled={!fridayDay}>
          <Plus className="mr-2 h-4 w-4" />
          {fridayDay ? "Add Friday activity" : "No Friday in range"}
        </Button>
      </div>

      {draft && (
        <Card className="border-accent/60">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">
              {draft.mode === "new" ? "Add Friday activity" : "Edit Friday workshop"}
            </CardTitle>
            <CardDescription>
              Day {draft.block.day} · {labels[draft.block.day - 1] ?? ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="cal-label">Title</Label>
                <Input
                  id="cal-label"
                  value={draft.block.label}
                  onChange={(e) =>
                    setDraft({ ...draft, block: { ...draft.block, label: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cal-start">Start</Label>
                <Input
                  id="cal-start"
                  type="time"
                  value={toClock(draft.block.start_min)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      block: { ...draft.block, start_min: fromClock(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cal-end">End</Label>
                <Input
                  id="cal-end"
                  type="time"
                  value={toClock(draft.block.end_min)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      block: { ...draft.block, end_min: fromClock(e.target.value) },
                    })
                  }
                />
              </div>
            </div>

            {draftIssues.length > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-burnt/40 bg-burnt/5 p-3 text-sm"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burnt" />
                <ul className="space-y-1">
                  {draftIssues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={save} disabled={draftIssues.length > 0}>
                {draft.mode === "new" ? "Add to schedule" : "Save changes"}
              </Button>
              <Button variant="ghost" onClick={() => setDraft(null)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {labels.map((label, idx) => {
          const day = idx + 1;
          const blocks = state.itinerary
            .filter((b) => b.day === day)
            .sort((a, b) => a.start_min - b.start_min);
          const isFriday = fridayDay === day;
          return (
            <Card key={label} className={isFriday ? "border-accent/60" : undefined}>
              <CardHeader className="pb-2">
                <CardTitle className="font-display text-lg">
                  Day {day} · {label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border">
                  {blocks.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium">{b.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatMin(b.start_min)} – {formatMin(b.end_min)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {b.type === "meal" && <Badge variant="outline">Meal</Badge>}
                        {b.editable && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${b.label}`}
                            onClick={() => openEdit(b)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {b.id.startsWith(CUSTOM_PREFIX) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Remove ${b.label}`}
                            onClick={() => removeBlock(b.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <SampleNote>Times and activities are sample entries for demonstration.</SampleNote>
    </div>
  );
}
