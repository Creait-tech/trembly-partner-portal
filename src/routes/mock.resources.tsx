import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check, Clock, FileText } from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMock } from "@/lib/mock/mock-context";
import { RETREAT } from "@/lib/mock/fixtures";

export const Route = createFileRoute("/mock/resources")({
  head: () => ({
    meta: [
      { title: "Resources & Support — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Sample resources and support scope for The Reset Retreat, a fictional preview.",
      },
      { property: "og:title", content: "Resources & Support — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample resources and support for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockResourcesPage,
});

function MockResourcesPage() {
  return (
    <HostChrome>
      <ResourcesContent />
    </HostChrome>
  );
}

function ResourcesContent() {
  const { setComposeTarget } = useMock();
  const navigate = useNavigate();

  function requestQuote(service: string) {
    setComposeTarget({
      threadId: "thread-trembly",
      prefill: `Hi Taylor, I'd like a quote for ${service}.`,
    });
    navigate({ to: "/mock/messages" });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl">Resources &amp; Support</h1>
        <p className="text-sm text-muted-foreground">
          {RETREAT.name} · {RETREAT.packageName}
        </p>
      </div>

      {/* What's included */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">What's included in your portal</CardTitle>
          <CardDescription>
            Venue booking progress, contacting Trembly, guest room registration, waiver tracking,
            and self-service design with catering and add-on requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <IncludedItem
            icon={<Check className="h-4 w-4" />}
            title="Booking progress"
            desc="Track your retreat dates and venue hold status."
          />
          <IncludedItem
            icon={<Check className="h-4 w-4" />}
            title="Message Center"
            desc="Message your Trembly team, caterer, instructors, and guests in one place."
          />
          <IncludedItem
            icon={<Check className="h-4 w-4" />}
            title="Guest room registration"
            desc="Register your guests and assign rooms as enrollment opens."
          />
          <IncludedItem
            icon={<Check className="h-4 w-4" />}
            title="Waiver tracking"
            desc="Collect and track signed guest waivers."
          />
          <IncludedItem
            icon={<Check className="h-4 w-4" />}
            title="Retreat Design"
            desc="Choose your preferred caterer and request quotes for catering and add-ons like yoga or massage."
          />
          <IncludedItem
            icon={<Check className="h-4 w-4" />}
            title="Included on-site support"
            desc="Part of standard hosting: for scheduled services, staff handle meal table setup, service, and cleanup or breakdown — and get the fire ready for a scheduled fire pit."
          />
        </CardContent>
      </Card>

      {/* Optional upgrades */}
      <div className="grid gap-4 md:grid-cols-2">
        <UpgradeCard
          icon={<Clock className="h-5 w-5 text-accent" />}
          title="Dedicated Retreat Coordinator"
          desc="The retreat equivalent of a wedding coordinator. Share your vision and how you want it run; your coordinator helps plan the itinerary, activities, and excursions ahead of time, then manages the schedule and behind-the-scenes details during the retreat so you can focus on leading. Hours scoped to your retreat."
          onRequest={() => requestQuote("Dedicated Retreat Coordinator")}
        />
        <UpgradeCard
          icon={<BookOpen className="h-5 w-5 text-accent" />}
          title="Marketing & Website Launch"
          desc="Trembly can build your retreat landing page, set up guest registration and payment collection when requested, and plan promotion or manage paid ads to help fill seats. Ad spend is quoted separately, and enrollment is never guaranteed."
          onRequest={() => requestQuote("Marketing & Website Launch")}
        />
      </div>

      {/* Resource library */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Resource library</CardTitle>
          <CardDescription>Guides and tutorials to help you plan your retreat.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <ResourceItem
            icon={<FileText className="h-4 w-4" />}
            title="Planning your retreat dates"
            desc="How duration affects venue and catering."
          />
          <ResourceItem
            icon={<FileText className="h-4 w-4" />}
            title="Pricing your retreat tickets"
            desc="Understanding per-day venue rates and guest count."
          />
          <ResourceItem
            icon={<FileText className="h-4 w-4" />}
            title="Guest rooming guide"
            desc="Room types, capacity, and how to assign guests."
          />
          <ResourceItem
            icon={<FileText className="h-4 w-4" />}
            title="Choosing your caterer"
            desc="What to consider when requesting a catering quote."
          />
          <ResourceItem
            icon={<FileText className="h-4 w-4" />}
            title="Waiver basics"
            desc="Collecting and tracking guest waivers."
          />
          <ResourceItem
            icon={<FileText className="h-4 w-4" />}
            title="Avatar development"
            desc="Understanding your ideal guest for marketing."
          />
        </CardContent>
      </Card>

      {/* Next actions */}
      <Card className="border-accent/40 bg-accent/5">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Your next steps</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/mock/design">
              Open Build and Design My Retreat
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/mock/messages">
              Message your coordinator
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/mock/budget">
              Budget &amp; Pricing
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      <SampleNote>Trembly will confirm availability and pricing.</SampleNote>
    </div>
  );
}

function IncludedItem({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border p-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </span>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

function UpgradeCard({
  icon,
  title,
  desc,
  onRequest,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  onRequest: () => void;
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          {icon}
          <CardTitle className="font-display text-base">{title}</CardTitle>
        </div>
        <Badge variant="outline" className="w-fit">
          Optional upgrade
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 text-sm">
        <p className="text-muted-foreground">{desc}</p>
        <div className="mt-auto">
          <p className="text-xs font-medium text-foreground">Pricing: Request a quote</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={onRequest}>
            Request a quote
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ResourceItem({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border p-3">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
