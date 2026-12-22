import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Confetti } from "@/components/mock/confetti";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useMock } from "@/lib/mock/mock-context";
import {
  campusOption,
  RETREAT,
  TASKS,
  type MockGuest,
  type MockTask,
  type TaskStatus,
} from "@/lib/mock/fixtures";
import { CATERERS, EXPERIENCES, guestThread, isQuoteOnly, threadById } from "@/lib/mock/catalogs";
import { daysUntilArrival, summarize } from "@/lib/mock/mock-calc";
import { formatCents } from "@/lib/calculations";

// Explicitly labeled fictional sample enrollment for the demo dashboard.
// Standalone seeds — NOT derived from the roster or any profitability scenario.
const SAMPLE_TICKETS_SOLD = 12;
const SAMPLE_TICKET_GOAL = 20;

const STAGES = [
  "Getting Started",
  "Design Your Retreat",
  "Pricing & Experiences",
  "Launch & Enrollment",
  "Prepare for Your Guests",
  "Host & Close Out",
];
const CURRENT_STAGE_INDEX = 1;

const STATUS_LABELS: Record<TaskStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  waiting: "Waiting",
  blocked: "Blocked",
  done: "Complete",
};

const ACTION_LABELS: Record<TaskStatus, string> = {
  not_started: "Start",
  in_progress: "Continue",
  waiting: "Review",
  blocked: "Resolve",
  done: "View",
};

function effectiveStatus(task: MockTask, overrides: Record<string, TaskStatus>): TaskStatus {
  return overrides[task.id] ?? task.seedStatus;
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// Resolves a demo thread id to a readable conversation label (team, caterer, or guest).
function conversationLabel(threadId: string, guests: MockGuest[]): string {
  const thread = threadById(threadId);
  if (thread) return thread.label;
  const caterer = CATERERS.find((c) => c.threadId === threadId);
  if (caterer) return caterer.name;
  const guest = guests.find((g) => guestThread(g).id === threadId);
  if (guest) return guest.name;
  return "Conversation";
}

interface NextStep {
  id: string;
  name: string;
  detail: string;
  badge: string;
  action: string;
  to: "/mock/design" | "/mock/guests" | "/mock/calendar";
}

export const Route = createFileRoute("/mock/host")({
  head: () => ({
    meta: [
      { title: "Host Dashboard — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Sample host dashboard for The Reset Retreat, a fictional preview.",
      },
      { property: "og:title", content: "Host Dashboard — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample host dashboard for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockHostPage,
});

function MockHostPage() {
  return (
    <HostChrome>
      <HostHome />
    </HostChrome>
  );
}

function HostHome() {
  const { state } = useMock();
  const s = summarize(state);
  const opt = campusOption(state.campusId);

  // --- Countdown ---
  const days = daysUntilArrival(state.arrivalDate);
  const isArrivalDay = days === 0;
  let countdownText: string;
  if (days > 1) countdownText = `Your retreat starts in ${days} days`;
  else if (days === 1) countdownText = "Your retreat starts tomorrow";
  else if (days === 0) countdownText = "Today's your retreat day!";
  else {
    const depDays = daysUntilArrival(state.departureDate);
    if (depDays >= 0) countdownText = "Your retreat is underway";
    else countdownText = `Your retreat ended ${plural(Math.abs(depDays), "day")} ago`;
  }

  // --- Next steps: derived from current state, no invented dates ---
  const steps: NextStep[] = [];
  const briefTask = TASKS.find((t) => t.id === "task-brief");
  if (briefTask) {
    const st = effectiveStatus(briefTask, state.taskStatuses);
    if (st !== "done") {
      steps.push({
        id: briefTask.id,
        name: briefTask.name,
        detail: briefTask.stage,
        badge: STATUS_LABELS[st],
        action: ACTION_LABELS[st],
        to: "/mock/design",
      });
    }
  }
  // Rooming & waivers: one combined item, detail built only from actual roster state.
  const unassignedGuests = state.guests.filter((g) => !g.room).length;
  const notYetRegistered = Math.max(state.headcount - state.guests.length, 0);
  const waiversPending = state.guests.filter((g) => !g.waiverComplete).length;
  if (unassignedGuests > 0) {
    steps.push({
      id: "step-rooms",
      name: "Assign rooms",
      detail: `${plural(unassignedGuests, "registered guest")} without a room`,
      badge: "Action needed",
      action: "Assign",
      to: "/mock/guests",
    });
  } else if (notYetRegistered > 0 || waiversPending > 0) {
    const parts: string[] = [];
    if (notYetRegistered > 0)
      parts.push(`${plural(notYetRegistered, "planned guest")} not yet on the roster`);
    if (waiversPending > 0)
      parts.push(`${waiversPending} of ${state.guests.length} waivers awaiting completion`);
    steps.push({
      id: "step-guests",
      name: "Complete guest registration & waivers",
      detail: parts.join(" · "),
      badge: "Action needed",
      action: "Review",
      to: "/mock/guests",
    });
  }
  steps.push({
    id: "step-itinerary",
    name: "Review your daily schedule",
    detail: `${plural(s.days, "day")} of programming · ${plural(state.itinerary.length, "schedule block")}`,
    badge: "Draft",
    action: "Review",
    to: "/mock/calendar",
  });
  const nextSteps = steps.slice(0, 3);

  // --- Team progress (Trembly Bald coordinator tasks) ---
  const teamTasks = TASKS.filter((t) => t.responsible === "Coordinator");
  const teamDone = teamTasks.filter(
    (t) => effectiveStatus(t, state.taskStatuses) === "done",
  ).length;
  const teamTotal = teamTasks.length;

  // --- Enrollment: sample tickets, separate from the roster counts ---
  const ticketsRemaining = Math.max(SAMPLE_TICKET_GOAL - SAMPLE_TICKETS_SOLD, 0);
  const registeredGuests = state.guests.length;
  const guestsWithRooms = state.guests.filter((g) => g.room).length;
  const waiversCompleted = state.guests.filter((g) => g.waiverComplete).length;

  // --- Planning at a glance ---
  const caterer = CATERERS.find((c) => c.id === state.preferredCatererId);
  const selectedExps = EXPERIENCES.filter((e) => state.selectedExperiences.includes(e.id));

  // Message Center: latest demo message sent, otherwise the latest seeded message from Trembly Bald.
  const totalSent = Object.values(state.messages).reduce((sum, msgs) => sum + msgs.length, 0);
  let messagePreview: { label: string; text: string } | null = null;
  if (totalSent > 0) {
    const sentIds = Object.keys(state.messages).filter(
      (id) => (state.messages[id] ?? []).length > 0,
    );
    const lastId = sentIds[sentIds.length - 1];
    const lastMsgs = lastId ? (state.messages[lastId] ?? []) : [];
    const lastText = lastMsgs[lastMsgs.length - 1];
    if (lastId && lastText) {
      messagePreview = { label: conversationLabel(lastId, state.guests), text: lastText };
    }
  } else {
    const trembly = threadById("thread-trembly");
    const lastIncoming = [...(trembly?.seed ?? [])].reverse().find((m) => m.from === "them");
    if (trembly && lastIncoming) {
      messagePreview = { label: `${trembly.label} · ${trembly.who}`, text: lastIncoming.text };
    }
  }

  return (
    <div className="space-y-6">
      {isArrivalDay && <Confetti fireKey={state.arrivalDate} />}

      {/* 1 — Compact retreat overview */}
      <Card>
        <CardContent className="space-y-4 p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl">{RETREAT.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="outline">{RETREAT.packageName}</Badge>
                <Badge variant="outline">{opt.name}</Badge>
                <span>{s.dateRange}</span>
                <span aria-hidden>·</span>
                <span>{s.nights} nights</span>
                <span aria-hidden>·</span>
                <span>{state.headcount} planned guests</span>
              </div>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link to="/mock/journey">
                View full roadmap
                <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </Button>
          </div>
          <div
            className={`flex items-center gap-3 rounded-lg border p-3 ${
              isArrivalDay ? "border-golden/50 bg-golden/10" : "border-accent/30 bg-accent/5"
            }`}
          >
            <Clock className="h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="font-medium">{countdownText}</p>
              <p className="text-xs text-muted-foreground">
                Current stage: {STAGES[CURRENT_STAGE_INDEX]}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2 & 3 — Next steps + What Trembly Bald is handling */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-lg">Your next steps</CardTitle>
            <CardDescription>The most relevant actions for you right now.</CardDescription>
          </CardHeader>
          <CardContent>
            {nextSteps.length === 0 ? (
              <div className="flex items-center gap-3 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                <span>Nothing needs your action right now.</span>
              </div>
            ) : (
              <ol className="space-y-3">
                {nextSteps.map((step, i) => (
                  <li
                    key={step.id}
                    className="flex items-start gap-3 rounded-lg border border-border p-3"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {i + 1}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-medium leading-tight">{step.name}</p>
                      <p className="text-xs text-muted-foreground">{step.detail}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="outline">{step.badge}</Badge>
                      </div>
                    </div>
                    <Button asChild size="sm" variant="outline" className="shrink-0">
                      <Link to={step.to}>
                        {step.action}
                        <ArrowRight className="ml-1 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base">What Trembly Bald is handling</CardTitle>
            <CardDescription className="text-xs">
              Team progress · separate from your roadmap
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Coordinator tasks</span>
                <span className="font-medium">
                  {teamDone} of {teamTotal} complete
                </span>
              </div>
              <Progress value={teamTotal > 0 ? (teamDone / teamTotal) * 100 : 0} />
            </div>
            <ul className="space-y-2 text-sm">
              {teamTasks.map((task) => {
                const st = effectiveStatus(task, state.taskStatuses);
                const isDone = st === "done";
                return (
                  <li key={task.id} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                      )}
                      <span
                        className={`truncate ${isDone ? "text-muted-foreground line-through" : ""}`}
                      >
                        {task.name}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 text-xs ${
                        isDone ? "font-medium text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {STATUS_LABELS[st]}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* 4 — Enrollment */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-display text-lg">Enrollment</CardTitle>
            <Badge variant="outline" className="gap-1">
              <Sparkles className="h-3 w-3" />
              Sample data
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium">Tickets sold</span>
              <span className="text-muted-foreground">
                {SAMPLE_TICKETS_SOLD} of {SAMPLE_TICKET_GOAL} goal · {ticketsRemaining} remaining
              </span>
            </div>
            <Progress
              value={SAMPLE_TICKET_GOAL > 0 ? (SAMPLE_TICKETS_SOLD / SAMPLE_TICKET_GOAL) * 100 : 0}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Registered guests</p>
              <p className="font-display text-2xl">{registeredGuests}</p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Guests with rooms assigned</p>
              <p className="font-display text-2xl">{guestsWithRooms}</p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Waivers completed</p>
              <p className="font-display text-2xl">{waiversCompleted}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 5 — Planning at a glance */}
      <div>
        <h2 className="mb-3 font-display text-lg">Planning at a glance</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {/* Meals & Catering */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <UtensilsCrossed className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm">Meals &amp; Catering</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="font-medium">{caterer?.name ?? "No caterer selected"}</p>
              <p className="text-muted-foreground">
                {s.mealServices} meal services · {s.nights} nights
              </p>
              <p className="text-muted-foreground">
                Estimated total: {formatCents(s.cateringCents)}
              </p>
              {s.hasUnpricedCatering && (
                <p className="text-xs text-accent">
                  {s.catering.unpricedCount} service{s.catering.unpricedCount === 1 ? "" : "s"}{" "}
                  awaiting quote
                </p>
              )}
              <Button asChild size="sm" variant="ghost" className="mt-1 -ml-2">
                <Link to="/mock/design">Manage catering</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Experiences & Add-ons */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm">Experiences &amp; Add-ons</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              {selectedExps.length === 0 ? (
                <p className="text-muted-foreground">No experiences selected yet.</p>
              ) : (
                selectedExps.map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{exp.name}</span>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {isQuoteOnly(exp) ? "Requested" : "Saved"}
                    </Badge>
                  </div>
                ))
              )}
              <Button asChild size="sm" variant="ghost" className="mt-1 -ml-2">
                <Link to="/mock/design">Manage experiences</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Guests & Rooming */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <BedDouble className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm">Guests &amp; Rooming</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="text-muted-foreground">
                {registeredGuests} registered · {guestsWithRooms} with rooms assigned
              </p>
              <p className="text-muted-foreground">
                {waiversCompleted} {waiversCompleted === 1 ? "waiver" : "waivers"} completed
              </p>
              <Button asChild size="sm" variant="ghost" className="mt-1 -ml-2">
                <Link to="/mock/guests">Manage rooming</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Retreat Calendar */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm">Retreat Calendar</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="text-muted-foreground">
                {s.days} days · {state.itinerary.length} schedule blocks
              </p>
              <Badge variant="outline" className="text-xs">
                Draft
              </Badge>
              <Button asChild size="sm" variant="ghost" className="mt-1 -ml-2">
                <Link to="/mock/calendar">Open calendar</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Message Center */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm">Message Center</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              {totalSent > 0 && (
                <p className="text-muted-foreground">{plural(totalSent, "demo message")} sent</p>
              )}
              {messagePreview && (
                <div className="rounded-md bg-muted p-2 text-xs">
                  <p className="font-medium text-foreground">{messagePreview.label}</p>
                  <p className="line-clamp-2 text-muted-foreground">{messagePreview.text}</p>
                </div>
              )}
              <Button asChild size="sm" variant="ghost" className="mt-1 -ml-2">
                <Link to="/mock/messages">Open your conversations</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Coordinator */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm">Your coordinator</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="font-medium">{RETREAT.coordinator}</p>
              <p className="text-muted-foreground">Next call to be scheduled</p>
              <Button asChild size="sm" variant="ghost" className="mt-1 -ml-2">
                <Link to="/mock/messages">Message your team</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 6 — Financial snapshot */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <CardTitle className="font-display text-lg">Financial snapshot</CardTitle>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/mock/budget">
              Budget &amp; Pricing
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Venue (net subtotal)</span>
            <span className="font-medium">{formatCents(s.venueNetCents)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Catering (estimate)</span>
            <span className="font-medium">{formatCents(s.cateringCents)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2">
            <span className="text-muted-foreground">Payments</span>
            <span className="italic text-muted-foreground">Payment tracking pending</span>
          </div>
          <SampleNote>Estimates only · see Budget &amp; Pricing for full detail.</SampleNote>
        </CardContent>
      </Card>
    </div>
  );
}
