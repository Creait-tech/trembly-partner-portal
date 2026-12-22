import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Circle, CircleDot } from "lucide-react";
import { db, must, errorMessage } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { NoEventYet, RetreatPageHeader, useCurrentEvent } from "@/components/event-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/journey")({
  head: () => ({
    meta: [
      { title: "My Retreat Journey — Trembly Bald" },
      { name: "description", content: "Six stages from booking to close-out, and what to do next." },
    ],
  }),
  component: JourneyPage,
});

const STAGES = [
  { key: "getting_started", label: "Getting Started", blurb: "Book your dates and set up your retreat." },
  { key: "design", label: "Design Your Retreat", blurb: "Shape the experience and who it is for." },
  { key: "pricing_experiences", label: "Pricing & Experiences", blurb: "Set your budget, prices and extras." },
  { key: "launch_enrollment", label: "Launch & Enrollment", blurb: "Open registration and fill your spots." },
  { key: "prepare", label: "Prepare for Your Guests", blurb: "Rooms, meals, schedule and final details." },
  { key: "closeout", label: "Host & Close Out", blurb: "Run your retreat and wrap up." },
] as const;

interface Task {
  id: string;
  name: string;
  stage: string | null;
  responsible_role: string;
  description: string | null;
  status: "not_started" | "in_progress" | "waiting" | "blocked" | "done" | "not_applicable";
  suggested_deadline: string | null;
}

function JourneyPage() {
  const { event, events, isLoading, select } = useCurrentEvent();
  const { isStaff } = useAuth();
  const qc = useQueryClient();
  const key = ["event-tasks", event?.id];

  const { data: tasks = [] } = useQuery({
    queryKey: key,
    enabled: !!event,
    queryFn: () =>
      must<Task[]>(db.from("event_tasks").select("*").eq("event_id", event!.id).order("created_at")),
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Task["status"] }) => {
      await must(db.from("event_tasks").update({ status }).eq("id", id).select("id"));
    },
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData<Task[]>(key, (old) => (old ?? []).map((t) => (t.id === id ? { ...t, status } : t)));
    },
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => void qc.invalidateQueries({ queryKey: key }),
  });

  const generate = useMutation({
    mutationFn: async () => {
      const { error } = await db.rpc("generate_event_tasks", { _event: event!.id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading) return null;

  const counted = tasks.filter((t) => t.status !== "not_applicable");
  const done = counted.filter((t) => t.status === "done").length;
  const currentIndex = event ? STAGES.findIndex((s) => s.key === event.current_stage) : -1;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <RetreatPageHeader
        title="My Retreat Journey"
        intro="Six stages from booking to close-out. Tick off your steps as you go. Steps marked Trembly Bald are ours to handle."
        events={events}
        event={event}
        onSelect={select}
      />
      {!event ? (
        <NoEventYet />
      ) : (
        <>
          <Card>
            <CardContent className="space-y-2 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{done} of {counted.length} steps done</span>
                <span className="text-muted-foreground">
                  {counted.length ? Math.round((done / counted.length) * 100) : 0}%
                </span>
              </div>
              <Progress value={counted.length ? (done / counted.length) * 100 : 0} />
            </CardContent>
          </Card>

          {tasks.length === 0 && isStaff && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-sm text-muted-foreground">This retreat has no steps yet.</p>
                <Button onClick={() => generate.mutate()} disabled={generate.isPending}>
                  Add the standard steps
                </Button>
              </CardContent>
            </Card>
          )}

          {STAGES.map((stage, i) => {
            const stageTasks = tasks.filter((t) => t.stage === stage.key && t.status !== "not_applicable");
            const state = i < currentIndex ? "past" : i === currentIndex ? "current" : "future";
            return (
              <Card key={stage.key} className={cn(state === "current" && "border-primary")}>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    {state === "past" ? (
                      <CheckCircle2 className="h-6 w-6 text-primary" />
                    ) : state === "current" ? (
                      <CircleDot className="h-6 w-6 text-accent" />
                    ) : (
                      <Circle className="h-6 w-6 text-muted-foreground" />
                    )}
                    <div>
                      <CardTitle className="font-display text-lg">
                        {i + 1}. {stage.label}
                        {state === "current" && <Badge className="ml-2 align-middle">You are here</Badge>}
                      </CardTitle>
                      <CardDescription>{stage.blurb}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                {stageTasks.length > 0 && (
                  <CardContent>
                    <ul className="space-y-2.5">
                      {stageTasks.map((t) => {
                        const mine = t.responsible_role === "host";
                        const canTick = mine || isStaff;
                        return (
                          <li key={t.id} className="flex items-start gap-3">
                            <Checkbox
                              className="mt-0.5"
                              checked={t.status === "done"}
                              disabled={!canTick}
                              aria-label={t.name}
                              onCheckedChange={(v) =>
                                setStatus.mutate({ id: t.id, status: v === true ? "done" : "not_started" })
                              }
                            />
                            <div className="min-w-0">
                              <p className={cn("text-sm", t.status === "done" && "text-muted-foreground line-through")}>
                                {t.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {mine ? "Your step" : "Trembly Bald"}
                                {t.status === "in_progress" && " · In progress"}
                                {t.status === "waiting" && " · Waiting"}
                                {t.status === "blocked" && " · Blocked"}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
}
