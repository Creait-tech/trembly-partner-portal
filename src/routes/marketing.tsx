import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { db, must, type Guest } from "@/lib/db";
import { accommodationCategoriesQuery } from "@/lib/queries";
import { dollars } from "@/lib/rate-card";
import { NoEventYet, RetreatPageHeader, useCurrentEvent } from "@/components/event-context";
import { RegistrationCard } from "@/routes/guests";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const NO_SEARCH = {} as never;

export const Route = createFileRoute("/marketing")({
  head: () => ({
    meta: [
      { title: "Marketing & Enrollment — Trembly Bald" },
      { name: "description", content: "Open registration, share your link and watch your retreat fill." },
    ],
  }),
  component: MarketingPage,
});

function MarketingPage() {
  const { event, events, isLoading, select } = useCurrentEvent();
  const { data: guests = [] } = useQuery({
    queryKey: ["guests", event?.id],
    enabled: !!event,
    queryFn: () => must<Guest[]>(db.from("guests").select("*").eq("event_id", event!.id).order("created_at")),
  });
  const { data: roomTypes = [] } = useQuery(accommodationCategoriesQuery);

  if (isLoading) return null;
  const signedUp = guests.filter((g) => g.guest_type === "guest" && g.status !== "cancelled");
  const enrolled = signedUp.filter((g) => g.status !== "waitlist").length;
  const waitlist = signedUp.length - enrolled;
  const paid = signedUp.filter((g) => g.payment_status === "paid" || g.payment_status === "deposit").length;
  const viaLink = signedUp.filter((g) => g.source === "registration").length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <RetreatPageHeader
        title="Marketing & Enrollment"
        intro="Open registration, share one link everywhere you promote, and watch your retreat fill."
        events={events}
        event={event}
        onSelect={select}
      />
      {!event ? (
        <NoEventYet />
      ) : (
        <>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-lg">Enrollment</CardTitle>
              <CardDescription>
                {event.guest_capacity
                  ? `${enrolled} of ${event.guest_capacity} spots filled`
                  : `${enrolled} guests so far. Set a guest limit below to track how full you are.`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {event.guest_capacity ? <Progress value={Math.min(100, (enrolled / event.guest_capacity) * 100)} /> : null}
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Mini label="Enrolled" value={enrolled} />
                <Mini label="Signed up by link" value={viaLink} />
                <Mini label="Paid or deposit in" value={paid} />
                <Mini label="Waitlist" value={waitlist} />
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/guests" search={NO_SEARCH}>Open the guest list</Link>
              </Button>
            </CardContent>
          </Card>

          <RegistrationCard event={event} />

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-lg">Room types and suggested ticket prices</CardTitle>
              <CardDescription>
                A starting point for what to charge each guest by room type. Test your own prices in the
                Profitability Simulator before you publish them.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border/60 text-sm">
                {roomTypes.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-xs text-muted-foreground">{r.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="tabular-nums">{dollars(Number(r.suggested_price_cents))}</p>
                      <p className="text-xs text-muted-foreground">{r.standard_positions} spots</p>
                    </div>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link to="/simulator" search={NO_SEARCH}>Open the simulator</Link>
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
