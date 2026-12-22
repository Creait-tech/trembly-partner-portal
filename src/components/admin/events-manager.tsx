import { useState } from "react";
import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  adminEventsQuery,
  adminEventDetailQuery,
  adminEventAvatarQuery,
} from "@/lib/admin-queries";
import {
  formatCents,
  calcNights,
  calcChargeableDays,
  calcMealQuantities,
  calcTotalCovers,
} from "@/lib/calculations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { db, must, errorMessage } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format, parseISO, differenceInCalendarDays } from "date-fns";
import {
  ChevronRight,
  ArrowLeft,
  CalendarDays,
  Users,
  TrendingUp,
  CheckCircle2,
  Circle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NO_SEARCH = {} as never;
const NO_PARAMS = {} as never;

const STAGE_LABELS: Record<string, string> = {
  getting_started: "Getting Started",
  design: "Design Your Retreat",
  pricing_experiences: "Pricing & Experiences",
  launch_enrollment: "Launch & Enrollment",
  prepare: "Prepare for Guests",
  closeout: "Host & Close Out",
};

const STAGE_ORDER = [
  "getting_started",
  "design",
  "pricing_experiences",
  "launch_enrollment",
  "prepare",
  "closeout",
];

const TASK_STATUS_STYLES: Record<string, string> = {
  not_started: "bg-muted text-muted-foreground",
  in_progress: "bg-accent/15 text-accent",
  waiting: "bg-terracotta/15 text-terracotta",
  blocked: "bg-burnt/15 text-burnt",
  done: "bg-moss/20 text-moss",
  not_applicable: "bg-muted text-muted-foreground/60",
};

function NewRetreat() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const datesOk = (!arrival && !departure) || (!!arrival && !!departure && departure > arrival);
  const create = useMutation({
    mutationFn: async () => {
      await must(
        db
          .from("retreat_events")
          .insert({
            name: name.trim(),
            arrival_date: arrival || null,
            departure_date: departure || null,
          })
          .select("id"),
      );
    },
    onSuccess: () => {
      toast.success(
        "Retreat created. Next: Booking & payments, to add the price and invite the host.",
      );
      setName("");
      setArrival("");
      setDeparture("");
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">New retreat</CardTitle>
        <CardDescription>
          Add a retreat once it is booked. The planning steps are filled in for you.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="nr-name">Retreat name</Label>
            <Input id="nr-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nr-arrival">Arrival</Label>
            <Input
              id="nr-arrival"
              type="date"
              value={arrival}
              onChange={(e) => setArrival(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nr-departure">Departure</Label>
            <Input
              id="nr-departure"
              type="date"
              value={departure}
              onChange={(e) => setDeparture(e.target.value)}
            />
          </div>
        </div>
        {!datesOk && <p className="text-xs text-destructive">Departure must be after arrival.</p>}
        <Button
          onClick={() => create.mutate()}
          disabled={create.isPending || !name.trim() || !datesOk}
        >
          Create retreat
        </Button>
      </CardContent>
    </Card>
  );
}

export function EventsManager() {
  const { data: events } = useSuspenseQuery(adminEventsQuery);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (selectedId) {
    return <EventDetail eventId={selectedId} onBack={() => setSelectedId(null)} />;
  }

  return (
    <div className="space-y-6">
      <NewRetreat />
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Retreat Events</CardTitle>
          <CardDescription>
            Every host's retreat workspace. Open any event to view its full planning progress,
            tasks, selections, finances, avatar work and scenarios — exactly what the host sees.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {events && events.length > 0 ? (
            events.map((e) => {
              const arrival = e.arrival_date ? parseISO(e.arrival_date) : null;
              const daysOut = arrival ? differenceInCalendarDays(arrival, new Date()) : null;
              const stageIdx = STAGE_ORDER.indexOf(e.current_stage);
              return (
                <button
                  key={e.id}
                  onClick={() => setSelectedId(e.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-border p-4 text-left transition-colors hover:border-accent hover:bg-accent/5"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{e.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {e.status}
                      </Badge>
                      {e.package && (
                        <Badge variant="secondary" className="text-xs">
                          {e.package.name}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {e.arrival_date
                          ? format(parseISO(e.arrival_date), "MMM d, yyyy")
                          : "Dates TBD"}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {e.paying_guest_count} guests
                      </span>
                      {daysOut != null && daysOut >= 0 && <span>{daysOut} days to arrival</span>}
                      {e.contracted_fee_cents != null && (
                        <span className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          {formatCents(Number(e.contracted_fee_cents))}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Progress value={e.planning_progress} className="h-1.5 max-w-[160px]" />
                      <span className="text-xs text-muted-foreground">
                        {STAGE_LABELS[e.current_stage] ?? e.current_stage} · {e.planning_progress}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {stageIdx >= 0 && (
                      <div className="hidden items-center gap-1 sm:flex">
                        {STAGE_ORDER.map((s, i) => (
                          <span
                            key={s}
                            className={cn(
                              "h-1.5 w-6 rounded-full",
                              i < stageIdx ? "bg-moss" : i === stageIdx ? "bg-accent" : "bg-muted",
                            )}
                          />
                        ))}
                      </div>
                    )}
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  </div>
                </button>
              );
            })
          ) : (
            <p className="py-8 text-center text-muted-foreground">No retreat events yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EventDetail({ eventId, onBack }: { eventId: string; onBack: () => void }) {
  const { data: events } = useSuspenseQuery(adminEventsQuery);
  const { data: detail } = useSuspenseQuery(adminEventDetailQuery(eventId));
  const { data: avatar } = useSuspenseQuery(adminEventAvatarQuery(eventId));
  const qc = useQueryClient();
  const event = events?.find((e) => e.id === eventId);

  if (!event || !detail) return null;

  const nights =
    event.arrival_date && event.departure_date
      ? calcNights(event.arrival_date, event.departure_date)
      : 0;
  const chargeableDays = calcChargeableDays(nights);
  const diners = event.paying_guest_count + event.host_count + event.staff_count;
  const mealQty = nights > 0 ? calcMealQuantities(nights) : null;
  const covers = mealQty ? calcTotalCovers(nights, diners) : 0;

  const tasks = detail.tasks ?? [];
  const taskDone = tasks.filter((t) => t.status === "done").length;
  const taskBlocked = tasks.filter((t) => t.status === "blocked").length;
  const taskWaiting = tasks.filter((t) => t.status === "waiting").length;

  const avatarAnswered = (avatar ?? []).filter((a) => a.status === "complete").length;
  const avatarTotal = 62;

  const lineItems = detail.lineItems ?? [];
  const estimatedTotal = lineItems.reduce((s, l) => s + Number(l.amount_cents ?? 0), 0);
  const unpriced = lineItems.filter((l) => l.is_unpriced).length;

  const scenarios = detail.scenarios ?? [];
  const officialScenario = scenarios.find((s) => s.is_official);

  async function setStage(stage: string) {
    const { error } = await supabase
      .from("retreat_events")
      .update({ current_stage: stage as Database["public"]["Enums"]["app_stage"] })
      .eq("id", eventId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Stage set to ${STAGE_LABELS[stage] ?? stage}`);
    qc.invalidateQueries({ queryKey: ["admin", "events"] });
    qc.invalidateQueries({ queryKey: ["events"] });
  }

  async function setTaskStatus(taskId: string, status: string) {
    const { error } = await supabase
      .from("event_tasks")
      .update({ status: status as Database["public"]["Enums"]["task_status"] })
      .eq("id", taskId);
    if (error) {
      toast.error(error.message);
      return;
    }
    qc.invalidateQueries({ queryKey: ["admin", "event", eventId] });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="mr-1 h-4 w-4" /> All events
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Master control — stage:</span>
          <Select value={event.current_stage} onValueChange={setStage}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAGE_ORDER.map((s) => (
                <SelectItem key={s} value={s}>
                  {STAGE_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Header */}
      <Card className="bg-gradient-to-br from-forest to-[oklch(0.22_0.04_152)] text-cream">
        <CardContent className="p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm uppercase tracking-wider text-cream/60">Retreat</p>
              <h2 className="font-display text-2xl text-cream">{event.name}</h2>
              <p className="mt-1 text-sm text-cream/70">
                {event.arrival_date && event.departure_date
                  ? `${format(parseISO(event.arrival_date), "MMM d")} – ${format(parseISO(event.departure_date), "MMM d, yyyy")}`
                  : "Dates to be confirmed"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {event.package && (
                  <Badge className="bg-terracotta/20 text-cream">{event.package.name}</Badge>
                )}
                <Badge variant="outline" className="border-cream/30 text-cream">
                  {event.status}
                </Badge>
              </div>
            </div>
            <div className="flex gap-4 text-center">
              <div>
                <p className="font-display text-3xl font-bold text-golden">{nights}</p>
                <p className="text-xs text-cream/60">nights</p>
              </div>
              <div>
                <p className="font-display text-3xl font-bold text-golden">{chargeableDays}</p>
                <p className="text-xs text-cream/60">days</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MiniStat
          label="Planning Progress"
          value={`${event.planning_progress}%`}
          icon={CheckCircle2}
        />
        <MiniStat
          label="Tasks"
          value={`${taskDone} / ${tasks.length} done`}
          icon={Circle}
          sub={
            taskBlocked > 0
              ? `${taskBlocked} blocked`
              : taskWaiting > 0
                ? `${taskWaiting} waiting`
                : undefined
          }
        />
        <MiniStat label="Avatar Work" value={`${avatarAnswered} / ${avatarTotal}`} icon={Users} />
        <MiniStat
          label="Estimated Cost"
          value={formatCents(estimatedTotal)}
          icon={TrendingUp}
          sub={unpriced > 0 ? `${unpriced} unpriced` : undefined}
        />
      </div>

      {/* Quick links to the host workspaces */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">View as the host sees it</CardTitle>
          <CardDescription>
            Open any workspace to interact with this event exactly as the host does.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[
            { to: "/build", label: "Build My Retreat" },
            { to: "/design", label: "Retreat Design" },
            { to: "/avatar", label: "Know Your Ideal Guest" },
            { to: "/budget", label: "Budget & Pricing" },
            { to: "/simulator", label: "Profitability Simulator" },
            { to: "/guests", label: "Guests & Rooming" },
            { to: "/calendar", label: "Retreat Calendar" },
          ].map((l) => (
            <Button key={l.to} asChild size="sm" variant="outline">
              <Link to={l.to} search={NO_SEARCH} params={NO_PARAMS}>
                {l.label}
                <ExternalLink className="ml-1 h-3 w-3 opacity-60" />
              </Link>
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Six-stage roadmap */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Retreat Journey</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {STAGE_ORDER.map((s, i) => {
              const currentIdx = STAGE_ORDER.indexOf(event.current_stage);
              const isComplete = currentIdx > i;
              const isCurrent = currentIdx === i;
              return (
                <button
                  key={s}
                  onClick={() => setStage(s)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-colors",
                    isCurrent
                      ? "border-accent bg-accent/10"
                      : isComplete
                        ? "border-moss/40 bg-moss/5"
                        : "border-border bg-card hover:border-accent/40",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold",
                      isCurrent
                        ? "bg-accent text-accent-foreground"
                        : isComplete
                          ? "bg-moss text-forest"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {isComplete ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                  </span>
                  <span className="text-xs font-medium leading-tight">{STAGE_LABELS[s]}</span>
                  {isCurrent && (
                    <span className="text-[10px] uppercase tracking-wide text-accent">Current</span>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Tasks */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Event Tasks</CardTitle>
            <CardDescription>
              Master control — change any task status. {taskDone} of {tasks.length} complete.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[28rem] space-y-2 overflow-y-auto">
            {tasks.length > 0 ? (
              tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium">{t.name}</p>
                    {t.description && (
                      <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                        {t.description}
                      </p>
                    )}
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {t.responsible_role}
                      </Badge>
                      {t.suggested_deadline && (
                        <span className="text-[10px] text-muted-foreground">
                          due {format(parseISO(t.suggested_deadline), "MMM d")}
                        </span>
                      )}
                    </div>
                  </div>
                  <Select value={t.status} onValueChange={(v) => setTaskStatus(t.id, v)}>
                    <SelectTrigger className="h-8 w-32 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        "not_started",
                        "in_progress",
                        "waiting",
                        "blocked",
                        "done",
                        "not_applicable",
                      ].map((s) => (
                        <SelectItem key={s} value={s} className="text-xs">
                          {s.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No tasks generated yet for this event.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Right column: catering + selections + finances */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Catering & Capacity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row label="Paying guests" value={String(event.paying_guest_count)} />
              <Row label="Hosts / staff" value={`${event.host_count} / ${event.staff_count}`} />
              <Row label="Total diners" value={String(diners)} />
              <Separator />
              {mealQty ? (
                <>
                  <Row label="Meal services" value={String(mealQty.totalServices)} />
                  <Row label="Breakfasts" value={String(mealQty.breakfasts)} />
                  <Row label="Regular lunches" value={String(mealQty.regularLunches)} />
                  <Row label="Light lunches" value={String(mealQty.lightLunches)} />
                  <Row label="Dinners" value={String(mealQty.dinners)} />
                  <Row label="Total covers" value={String(covers)} />
                </>
              ) : (
                <p className="text-xs text-muted-foreground">Dates required to calculate meals.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Selected Services</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {detail.selections && detail.selections.length > 0 ? (
                detail.selections.map((sel) => (
                  <div
                    key={sel.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{sel.service?.name ?? "Service"}</p>
                      <p className="text-xs text-muted-foreground">
                        {sel.pricing_method.replace(/_/g, " ")} · {sel.approval_status}
                      </p>
                    </div>
                    <span className="text-sm font-semibold">
                      {sel.confirmed_price_cents != null
                        ? formatCents(Number(sel.confirmed_price_cents))
                        : sel.estimated_price_cents != null
                          ? formatCents(Number(sel.estimated_price_cents))
                          : "Quote required"}
                    </span>
                  </div>
                ))
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No services selected yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Financial Line Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {lineItems.length > 0 ? (
                <>
                  {lineItems.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between rounded-lg border border-border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{l.label}</p>
                        <p className="text-xs text-muted-foreground">{l.category}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold">
                          {l.is_unpriced ? (
                            <Badge variant="outline" className="border-burnt text-burnt">
                              Unpriced
                            </Badge>
                          ) : (
                            formatCents(Number(l.amount_cents))
                          )}
                        </span>
                        {l.is_estimate && (
                          <p className="text-[10px] text-muted-foreground">estimate</p>
                        )}
                      </div>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex justify-between pt-1">
                    <span className="font-medium">Estimated total</span>
                    <span className="font-display font-bold">{formatCents(estimatedTotal)}</span>
                  </div>
                </>
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No financial line items yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Profitability Scenarios</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {scenarios.length > 0 ? (
                scenarios.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {s.name}
                        {s.is_official && (
                          <Badge variant="secondary" className="ml-2 text-[10px]">
                            Official
                          </Badge>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{s.approval_status}</p>
                    </div>
                    <div className="text-right text-sm">
                      {s.projected_profit_cents != null && (
                        <p
                          className={cn(
                            "font-semibold",
                            Number(s.projected_profit_cents) >= 0 ? "text-moss" : "text-burnt",
                          )}
                        >
                          {formatCents(Number(s.projected_profit_cents))}
                        </p>
                      )}
                      {s.break_even_guests != null && (
                        <p className="text-xs text-muted-foreground">
                          break-even {s.break_even_guests}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No scenarios saved yet.
                </p>
              )}
              {officialScenario && (
                <p className="pt-1 text-xs text-muted-foreground">
                  Official scenario changes do not auto-apply to the contracted retreat.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  icon: Icon,
  sub,
}: {
  label: string;
  value: string;
  icon: typeof TrendingUp;
  sub?: string | undefined;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="font-display text-lg font-semibold">{value}</p>
          {sub && (
            <p className="flex items-center gap-1 text-[11px] text-burnt">
              <AlertCircle className="h-3 w-3" />
              {sub}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
