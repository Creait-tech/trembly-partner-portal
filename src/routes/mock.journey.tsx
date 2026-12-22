import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Circle, Clock } from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMock } from "@/lib/mock/mock-context";
import { RETREAT, TASKS, type TaskStatus } from "@/lib/mock/fixtures";
import { summarize } from "@/lib/mock/mock-calc";
import { formatCents } from "@/lib/calculations";

export const Route = createFileRoute("/mock/journey")({
  head: () => ({
    meta: [
      { title: "My Retreat Journey — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Sample six-stage retreat journey for The Reset Retreat, a fictional preview.",
      },
      { property: "og:title", content: "My Retreat Journey — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample six-stage retreat journey for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockJourneyPage,
});

function MockJourneyPage() {
  return (
    <HostChrome>
      <JourneyContent />
    </HostChrome>
  );
}

const STAGES = [
  "Getting Started",
  "Design Your Retreat",
  "Pricing & Experiences",
  "Launch & Enrollment",
  "Prepare for Your Guests",
  "Host & Close Out",
];
const CURRENT_STAGE_INDEX = 1;

const STATUS_LABEL: Record<TaskStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  waiting: "Waiting",
  blocked: "Blocked",
  done: "Done",
};

function JourneyContent() {
  const { state } = useMock();
  const s = summarize(state);

  const doneTasks = TASKS.filter((t) => (state.taskStatuses[t.id] ?? t.seedStatus) === "done");
  const currentTasks = TASKS.filter((t) => {
    const status = state.taskStatuses[t.id] ?? t.seedStatus;
    return status === "in_progress" || status === "waiting";
  });
  const tremblyTasks = TASKS.filter((t) => t.responsible === "Coordinator");

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl">My Retreat Journey</h1>
        <p className="text-sm text-muted-foreground">
          {RETREAT.name} · {s.dateRange} · current stage: {RETREAT.currentStage}
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Six-stage roadmap</CardTitle>
          <CardDescription>
            {RETREAT.planningProgress}% planned · {doneTasks.length} of {TASKS.length} steps
            complete
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {STAGES.map((label, i) => {
              const done = i < CURRENT_STAGE_INDEX;
              const current = i === CURRENT_STAGE_INDEX;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                    current
                      ? "border-accent bg-accent/10 font-medium"
                      : done
                        ? "border-border bg-muted/40"
                        : "border-border text-muted-foreground"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Completed</CardTitle>
            <CardDescription>Steps you've finished so far</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {doneTasks.length === 0 && (
              <p className="text-sm text-muted-foreground">No completed steps yet.</p>
            )}
            {doneTasks.map((t) => (
              <div key={t.id} className="flex items-start gap-3 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.stage} · {t.responsible}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-accent/60">
          <CardHeader className="pb-2">
            <Badge className="w-fit">Your next actions</Badge>
            <CardTitle className="font-display text-lg">Design Your Retreat</CardTitle>
            <CardDescription>What's needed from you right now</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {currentTasks.length === 0 && (
              <p className="text-sm text-muted-foreground">No outstanding actions.</p>
            )}
            {currentTasks.map((t) => {
              const status = state.taskStatuses[t.id] ?? t.seedStatus;
              return (
                <div key={t.id} className="flex items-start gap-3 text-sm">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div className="flex-1">
                    <p className="font-medium">{t.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.stage} · {STATUS_LABEL[status]}
                    </p>
                  </div>
                </div>
              );
            })}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button asChild size="sm" variant="outline">
                <Link to="/mock/design">
                  Build and Design My Retreat
                  <ArrowRight className="ml-2 h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/mock/budget">
                  Budget & Pricing
                  <ArrowRight className="ml-2 h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/mock/calendar">
                  Retreat Calendar
                  <ArrowRight className="ml-2 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">What Trembly Bald is handling</CardTitle>
            <CardDescription>You don't need to chase these.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border text-sm">
              {tremblyTasks.map((t) => {
                const status = state.taskStatuses[t.id] ?? t.seedStatus;
                return (
                  <li key={t.id} className="flex items-center justify-between py-3">
                    <span>{t.name}</span>
                    <Badge variant="outline">{STATUS_LABEL[status]}</Badge>
                  </li>
                );
              })}
              <li className="flex items-center justify-between py-3">
                <span>Catering quote from our partner kitchen</span>
                <Badge variant="outline">In progress</Badge>
              </li>
              <li className="flex items-center justify-between py-3">
                <span>Budget modeling and pricing review</span>
                <Badge variant="outline">In progress</Badge>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Financial snapshot
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Venue (net subtotal)</span>
              <span className="font-semibold">{formatCents(s.venueNetCents)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Estimated catering</span>
              <span className="font-semibold">{formatCents(s.cateringCents)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Estimated profit</span>
              <span className="font-semibold">{formatCents(s.profitCents)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Planned guests</span>
              <span className="font-semibold">{state.headcount}</span>
            </div>
            <SampleNote />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
