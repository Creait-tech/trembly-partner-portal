// Home for everyone who is not a retreat host or on the team: vendors, co-hosts,
// cleaners, referral partners, and people who just made an account.
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Brush, ClipboardList, Gift, Handshake, Inbox, Store, UserCheck } from "lucide-react";
import { format } from "date-fns";
import { db, must, type PartnerApplication } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { STATUS_COPY } from "@/lib/application-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const NO_SEARCH = {} as never;

function Tile({ to, params, icon: Icon, title, body, badge }: {
  to: string;
  params?: Record<string, string>;
  icon: typeof Store;
  title: string;
  body: string;
  badge?: string | undefined;
}) {
  return (
    <Link to={to as never} params={(params ?? {}) as never} search={NO_SEARCH} className="group block">
      <Card className="h-full transition-colors group-hover:border-accent">
        <CardContent className="flex items-start gap-3 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {title}
              {badge && <Badge variant="secondary">{badge}</Badge>}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
          </div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
        </CardContent>
      </Card>
    </Link>
  );
}

export function PartnerHome() {
  const { user, fullName, hasRole } = useAuth();
  const { data: apps = [] } = useQuery({
    queryKey: ["my-applications", user?.id],
    enabled: !!user,
    queryFn: () => must<PartnerApplication[]>(db.from("partner_applications").select("*").eq("user_id", user!.id)),
  });
  const { data: pending = 0 } = useQuery({
    queryKey: ["my-pending-requests", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { count, error } = await db.from("partner_requests").select("id", { count: "exact", head: true }).eq("to_user", user!.id).eq("status", "pending");
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });
  const isCleaner = hasRole("cleaner", "property_ops");
  const { data: jobs = 0 } = useQuery({
    queryKey: ["my-open-turnovers", user?.id],
    enabled: !!user && isCleaner,
    queryFn: async () => {
      const { count, error } = await db.from("portal_turnovers").select("id", { count: "exact", head: true }).neq("status", "done");
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });

  const vendorApp = apps.find((a) => a.kind === "vendor");
  const cohostApp = apps.find((a) => a.kind === "cohost");
  const approved = hasRole("vendor", "cohost");
  const nothingYet = !approved && !isCleaner && !hasRole("affiliate") && apps.length === 0;
  const status = (a: PartnerApplication | undefined) => (a ? STATUS_COPY[a.status]?.label : undefined);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">Welcome{fullName ? `, ${fullName.split(" ")[0]}` : ""}</h1>
        <p className="text-sm text-muted-foreground">
          {nothingYet
            ? "Your account is ready. Pick what brings you here."
            : `Trembly Bald Partner Portal · ${format(new Date(), "EEEE, MMMM d")}`}
        </p>
      </div>

      {apps.filter((a) => a.status === "changes_requested").map((a) => (
        <Card key={a.id} className="border-accent">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">The team asked for a change to your {a.kind === "vendor" ? "vendor" : "co-host"} application</CardTitle>
            {a.admin_note && <CardDescription className="whitespace-pre-wrap">{a.admin_note}</CardDescription>}
          </CardHeader>
          <CardContent>
            <Button asChild size="sm">
              <Link to="/apply/$kind" params={{ kind: a.kind }} search={NO_SEARCH}>Update my application</Link>
            </Button>
          </CardContent>
        </Card>
      ))}

      <div className="grid gap-4 sm:grid-cols-2">
        {isCleaner && (
          <Tile to="/cleaning" icon={Brush} title="Cleaning" body="Cabins to turn over, with the checklist for each." badge={jobs > 0 ? `${jobs} open` : undefined} />
        )}
        {(approved || pending > 0) && (
          <Tile to="/requests" icon={Inbox} title="Requests" body="Inquiries from retreat hosts and partners. Accept, decline and message." badge={pending > 0 ? `${pending} new` : undefined} />
        )}
        {(vendorApp || nothingYet) && (
          <Tile
            to="/apply/$kind"
            params={{ kind: "vendor" }}
            icon={Store}
            title={vendorApp ? "My vendor profile" : "Apply as a vendor"}
            body={vendorApp ? "Keep your services, prices and documents current." : "Caterers, wellness pros, photographers, transport and more. About 10 minutes, and you can save and come back."}
            badge={status(vendorApp)}
          />
        )}
        {(cohostApp || nothingYet) && (
          <Tile
            to="/apply/$kind"
            params={{ kind: "cohost" }}
            icon={Handshake}
            title={cohostApp ? "My co-host profile" : "Join the co-host network"}
            body={cohostApp ? "Your profile other retreat leaders see." : "Retreat leaders and facilitators who want to team up on retreats here."}
            badge={status(cohostApp)}
          />
        )}
        {approved && <Tile to="/cohosts" icon={UserCheck} title="Co-host Network" body="Find retreat leaders to team up with." />}
        {hasRole("cohost") && <Tile to="/vendors" icon={ClipboardList} title="Find Vendors" body="Approved caterers, practitioners and other pros." />}
        <Tile to="/referrals" icon={Gift} title="Referrals" body="Earn 10% of lodging on retreats and group bookings you send our way." />
      </div>

      {nothingYet && (
        <Card className="border-dashed">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Booked a retreat, or invited by the team?</CardTitle>
            <CardDescription>
              Your retreat or crew screens appear as soon as you sign in with the same email address the Trembly Bald team has
              for you. You are signed in as {user?.email}. If that is a different address, sign out and create your account with
              the right one, or ask the team to update your invite.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}

/** A short "needs you" strip at the top of the team dashboard. */
export function TeamTodo() {
  const { data } = useQuery({
    queryKey: ["team-todo"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const n = async (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
        const { count, error } = await q;
        if (error) throw new Error(error.message);
        return count ?? 0;
      };
      const head = { count: "exact" as const, head: true };
      const [apps, edits, reports, invites] = await Promise.all([
        n(db.from("partner_applications").select("id", head).in("status", ["submitted", "under_review"])),
        n(db.from("partner_applications").select("id", head).eq("status", "approved").eq("has_pending_changes", true)),
        n(db.from("cleaning_reports").select("id", head).eq("status", "open")),
        n(db.from("invites").select("id", head).is("claimed_at", null)),
      ]);
      return { apps: apps + edits, reports, invites };
    },
  });
  if (!data) return null;
  const items = [
    { n: data.apps, label: "applications to review", to: "/admin" },
    { n: data.reports, label: "reports from the cleaning crew", to: "/cleaning" },
    { n: data.invites, label: "invites not signed in yet", to: "/admin" },
  ].filter((i) => i.n > 0);
  if (items.length === 0) return null;
  return (
    <Card className="border-accent">
      <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm">
        <span className="font-medium">Needs you</span>
        {items.map((i) => (
          <Link key={i.label} to={i.to as never} search={NO_SEARCH} className="underline">
            {i.n} {i.label}
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
