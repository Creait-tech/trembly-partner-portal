import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Gift } from "lucide-react";
import { usePortalSettings } from "@/routes/resources";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referrals — Trembly Bald" },
      { name: "description", content: "Refer a retreat host or group to Trembly Bald and earn 10%." },
    ],
  }),
  component: ReferralsPage,
});

function https(v: string | undefined): string | null {
  return v && v.startsWith("https://") ? v : null;
}

function ReferralsPage() {
  const { data: settings } = usePortalSettings();
  const dashboard = https(settings?.["affiliate_dashboard_url"]);
  const signup = https(settings?.["affiliate_signup_url"]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">Referrals</h1>
        <p className="text-sm text-muted-foreground">
          Know someone planning a retreat, a reunion or a company offsite? Send them our way.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl">
            <Gift className="h-5 w-5 text-accent" /> Earn 10% of lodging
          </CardTitle>
          <CardDescription>
            On retreats, whole-property buyouts, Lodge Buyouts and large groups you refer. If the same
            host books again, you earn again.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <ol className="list-decimal space-y-1.5 pl-5 text-muted-foreground">
            <li>Join the referral program and get your personal link.</li>
            <li>Share your link. Bookings that come through it are tracked for a year.</li>
            <li>Your referral dashboard shows your clicks, bookings and payouts.</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            {dashboard && (
              <Button asChild>
                <a href={dashboard} target="_blank" rel="noopener noreferrer">
                  Open my referral dashboard <ExternalLink className="ml-1 h-3.5 w-3.5" />
                </a>
              </Button>
            )}
            {signup && (
              <Button asChild variant={dashboard ? "outline" : "default"}>
                <a href={signup} target="_blank" rel="noopener noreferrer">
                  Join the referral program <ExternalLink className="ml-1 h-3.5 w-3.5" />
                </a>
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Your referral dashboard has its own sign-in, sent to you by email when you join. Single cabin
            stays do not earn a referral.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
