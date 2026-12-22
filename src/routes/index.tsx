import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { PartnerHome, TeamTodo } from "@/components/partner-home";
import { eventsQuery, packagesQuery } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { formatCents } from "@/lib/calculations";
import {
  CalendarDays,
  Map,
  Sparkles,
  TrendingUp,
  Users,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Mountain,
} from "lucide-react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";

// Shared empty search value: none of these routes declare search params.
const NO_SEARCH = {} as never;
const NO_PARAMS = {} as never;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home — Trembly Bald Partner Portal" },
      { name: "description", content: "Your Trembly Bald partner workspace." },
      { property: "og:title", content: "Home — Trembly Bald Partner Portal" },
      { property: "og:description", content: "Your Trembly Bald partner workspace." },
    ],
  }),
  beforeLoad: ({ context }) => {
    // Redirect to /auth handled by root shell; here we just ensure query client exists.
    void context;
  },
  component: HomePage,
});

const STAGES = [
  { key: "getting_started", label: "Getting Started", icon: Map },
  { key: "design", label: "Design Your Retreat", icon: Sparkles },
  { key: "pricing_experiences", label: "Pricing & Experiences", icon: TrendingUp },
  { key: "launch_enrollment", label: "Launch & Enrollment", icon: Users },
  { key: "prepare", label: "Prepare for Guests", icon: CalendarDays },
  { key: "closeout", label: "Host & Close Out", icon: CheckCircle2 },
];

function HomePage() {
  const { user, hasRole } = useAuth();

  if (!user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <Mountain className="mb-4 h-12 w-12 text-primary" />
        <h1 className="font-display text-2xl text-foreground">Welcome to Trembly Bald</h1>
        <p className="mt-2 text-muted-foreground">
          Sign in to access your retreat planning workspace.
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    );
  }

  if (hasRole("admin")) return <AdminDashboard />;
  if (hasRole("coordinator")) return <CoordinatorDashboard />;
  if (hasRole("host")) return <HostDashboard />;
  return <PartnerHome />;
}

function HostDashboard() {
  const { fullName } = useAuth();
  const { data: events } = useSuspenseQuery(eventsQuery);
  const { data: packages } = useSuspenseQuery(packagesQuery);

  const myEvent = events?.[0];
  const pkg = packages?.find((p) => p.id === myEvent?.package_id);

  const daysToArrival = myEvent?.arrival_date
    ? differenceInCalendarDays(parseISO(myEvent.arrival_date), new Date())
    : null;

  const currentStageIndex = myEvent ? STAGES.findIndex((s) => s.key === myEvent.current_stage) : -1;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Welcome header */}
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl text-foreground">
          Welcome back, {fullName ?? "Host"}
        </h1>
        <p className="text-muted-foreground">
          {myEvent ? `Planning: ${myEvent.name}` : "Let's start planning your retreat."}
        </p>
      </div>

      {!myEvent ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <Sparkles className="h-10 w-10 text-accent" />
            <div>
              <h2 className="font-display text-xl">No active retreat yet</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The Trembly Bald team sets up your retreat once your dates are booked. Then your
                countdown, guest list and next steps show up here.
              </p>
            </div>
            <Button asChild>
              <Link to="/build">
                <Sparkles className="mr-2 h-4 w-4" />
                Explore the Retreat Builder
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Top row: countdown + financial snapshot */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="md:col-span-2 bg-gradient-to-br from-forest to-[oklch(0.22_0.04_152)] text-cream">
              <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm uppercase tracking-wider text-cream/60">Retreat</p>
                  <h2 className="font-display text-2xl text-cream">{myEvent.name}</h2>
                  <p className="mt-1 text-sm text-cream/70">
                    {myEvent.arrival_date && myEvent.departure_date
                      ? `${format(parseISO(myEvent.arrival_date), "MMM d")} – ${format(parseISO(myEvent.departure_date), "MMM d, yyyy")}`
                      : "Dates to be confirmed"}
                  </p>
                  {pkg && <Badge className="mt-2 bg-terracotta/20 text-cream">{pkg.name}</Badge>}
                </div>
                <div className="text-center">
                  {daysToArrival != null && daysToArrival > 0 ? (
                    <>
                      <p className="font-display text-5xl font-bold text-golden">{daysToArrival}</p>
                      <p className="text-sm text-cream/60">days to arrival</p>
                    </>
                  ) : (
                    <p className="font-display text-lg text-cream/80">Arrival day</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Financial Snapshot
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Contracted fee</span>
                  <span className="font-semibold">
                    {myEvent.contracted_fee_cents
                      ? formatCents(Number(myEvent.contracted_fee_cents))
                      : "Estimate pending"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Paying guests</span>
                  <span className="font-semibold">{myEvent.paying_guest_count}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Planning progress</span>
                  <span className="font-semibold">{myEvent.planning_progress}%</span>
                </div>
                <Progress value={myEvent.planning_progress} className="mt-2" />
              </CardContent>
            </Card>
          </div>

          {/* Six-stage roadmap */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">Your Retreat Journey</CardTitle>
              <CardDescription>Six stages from start to a successful retreat.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {STAGES.map((stage, i) => {
                  const isComplete = currentStageIndex > i;
                  const isCurrent = currentStageIndex === i;
                  const Icon = stage.icon;
                  return (
                    <Link
                      key={stage.key}
                      to="/journey"
                      search={NO_SEARCH}
                      params={NO_PARAMS}
                      className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-colors ${
                        isCurrent
                          ? "border-accent bg-accent/10"
                          : isComplete
                            ? "border-moss/40 bg-moss/5"
                            : "border-border bg-card"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full ${
                          isCurrent
                            ? "bg-accent text-accent-foreground"
                            : isComplete
                              ? "bg-moss text-forest"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-medium leading-tight">{stage.label}</span>
                      {isComplete && <CheckCircle2 className="h-3 w-3 text-moss" />}
                      {isCurrent && (
                        <span className="text-[10px] uppercase tracking-wide text-accent">
                          Current
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Next actions + Continue Planning */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="font-display text-lg">My Next Actions</CardTitle>
                <CardDescription>Prioritized by deadline and milestone.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <NextActionItem
                  icon={Sparkles}
                  label="Complete your retreat design brief"
                  detail="38-question host questionnaire"
                  to="/design"
                  urgent
                />
                <NextActionItem
                  icon={TrendingUp}
                  label="Review your pricing & experiences"
                  detail="Approve your retreat offer and capacity"
                  to="/build"
                />
                <NextActionItem
                  icon={Users}
                  label="Avatar development exercises"
                  detail={pkg?.avatar_required ? "Required for your package" : "Optional"}
                  to="/design"
                />
              </CardContent>
            </Card>

            <Card className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="font-display text-lg">Continue Planning</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-end gap-3">
                <Button asChild size="lg" className="w-full">
                  <Link to="/build">
                    <ArrowRight className="mr-2 h-4 w-4" />
                    Continue Planning
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/simulator">
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Open Profitability Simulator
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function NextActionItem({
  icon: Icon,
  label,
  detail,
  to,
  urgent,
}: {
  icon: typeof Sparkles;
  label: string;
  detail: string;
  to: string;
  urgent?: boolean;
}) {
  return (
    <Link
      to={to}
      search={NO_SEARCH}
      params={NO_PARAMS}
      className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-accent hover:bg-accent/5"
    >
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${urgent ? "bg-burnt/10 text-burnt" : "bg-primary/10 text-primary"}`}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      {urgent && (
        <Badge variant="outline" className="border-burnt/40 text-burnt">
          <Clock className="mr-1 h-3 w-3" />
          Next
        </Badge>
      )}
      <ArrowRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}

function CoordinatorDashboard() {
  const { data: events } = useSuspenseQuery(eventsQuery);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-3xl">Coordinator Dashboard</h1>
      <TeamTodo />
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Assigned Retreats</CardTitle>
          <CardDescription>Manage coordination across all your events.</CardDescription>
        </CardHeader>
        <CardContent>
          {events && events.length > 0 ? (
            <div className="space-y-3">
              {events.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-lg border border-border p-4"
                >
                  <div>
                    <p className="font-medium">{e.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {e.arrival_date
                        ? format(parseISO(e.arrival_date), "MMM d, yyyy")
                        : "Dates TBD"}{" "}
                      · {e.paying_guest_count} guests
                    </p>
                  </div>
                  <Badge>{e.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-muted-foreground">No retreats assigned yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard() {
  const { data: events } = useSuspenseQuery(eventsQuery);
  const upcoming =
    events?.filter((e) => e.arrival_date && new Date(e.arrival_date) >= new Date()) ?? [];
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl">Business Dashboard</h1>
        <Button asChild variant="outline">
          <Link to="/admin" search={NO_SEARCH} params={NO_PARAMS}>
            Open Control Center
          </Link>
        </Button>
      </div>
      <TeamTodo />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Upcoming Retreats" value={upcoming.length} icon={CalendarDays} />
        <StatCard label="Total Events" value={events?.length ?? 0} icon={Mountain} />
        <StatCard
          label="Contracted Revenue"
          value={formatCents(
            events?.reduce((sum, e) => sum + Number(e.contracted_fee_cents ?? 0), 0) ?? 0,
          )}
          icon={TrendingUp}
        />
        <StatCard label="Decisions Pending" value={0} icon={AlertCircle} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Upcoming Retreats</CardTitle>
        </CardHeader>
        <CardContent>
          {upcoming.length > 0 ? (
            <div className="space-y-3">
              {upcoming.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-lg border border-border p-4"
                >
                  <div>
                    <p className="font-medium">{e.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(parseISO(e.arrival_date!), "MMM d, yyyy")} · {e.paying_guest_count}{" "}
                      guests
                    </p>
                  </div>
                  <Badge>{e.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-muted-foreground">No upcoming retreats.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof TrendingUp;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="font-display text-xl font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
