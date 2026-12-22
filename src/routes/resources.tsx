import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, FileText, LifeBuoy, Mail, Phone } from "lucide-react";
import { db, must } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/resources")({
  head: () => ({
    meta: [
      { title: "Resources & Support — Trembly Bald" },
      { name: "description", content: "Guides, templates and how to reach the Trembly Bald team." },
    ],
  }),
  component: ResourcesPage,
});

interface Resource {
  id: string;
  title: string;
  type: string;
  url: string | null;
  description: string | null;
}

export function usePortalSettings() {
  return useQuery({
    queryKey: ["portal-settings"],
    queryFn: async () => {
      const rows = await must<{ key: string; value: string | null }[]>(db.from("portal_settings").select("key, value"));
      return Object.fromEntries(rows.map((r) => [r.key, r.value ?? ""])) as Record<string, string>;
    },
    staleTime: 5 * 60_000,
  });
}

function ResourcesPage() {
  const { data: resources = [] } = useQuery({
    queryKey: ["resources-published"],
    queryFn: () =>
      must<Resource[]>(
        db.from("resources").select("id, title, type, url, description").eq("published", true).order("sort_order"),
      ),
  });
  const { data: settings } = usePortalSettings();
  const email = settings?.["support_email"];
  const phone = settings?.["support_phone"];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">Resources & Support</h1>
        <p className="text-sm text-muted-foreground">
          Guides and templates from the Trembly Bald team, and how to reach us.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <LifeBuoy className="h-5 w-5 text-accent" /> Need a hand?
          </CardTitle>
          <CardDescription>
            The fastest way to reach us is a message on your retreat. It keeps every answer in one place.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/messages" search={{}}>Message the team</Link>
          </Button>
          {email && (
            <Button asChild variant="outline">
              <a href={`mailto:${email}`}><Mail className="mr-2 h-4 w-4" />{email}</a>
            </Button>
          )}
          {phone && (
            <Button asChild variant="outline">
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}><Phone className="mr-2 h-4 w-4" />{phone}</a>
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Guides and templates</CardTitle>
        </CardHeader>
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing published yet. Guides will appear here as the team adds them.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {resources.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <FileText className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="font-medium">{r.title}</p>
                      {r.description && <p className="text-sm text-muted-foreground">{r.description}</p>}
                    </div>
                  </div>
                  {r.url?.startsWith("https://") && (
                    <Button asChild size="sm" variant="outline">
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        Open <ExternalLink className="ml-1 h-3 w-3" />
                      </a>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Good to know</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>Check-in and house rules are in your welcome guide from the team.</p>
          <p>Payments are made through the secure links the team sends you. They also show under Budget & Pricing.</p>
          <p>Cancellation and refund terms are the ones in your signed agreement.</p>
        </CardContent>
      </Card>
    </div>
  );
}
