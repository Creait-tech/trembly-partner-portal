import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FlaskConical, ShieldCheck, UserRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useMock } from "@/lib/mock/mock-context";

export const Route = createFileRoute("/mock/")({
  head: () => ({
    meta: [
      { title: "Staff Preview — Mock Host & Mock Admin (fixture data)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Choose Mock Host or Mock Admin. Fictional fixture data only.",
      },
      { property: "og:title", content: "Staff Preview — Trembly Bald" },
      {
        property: "og:description",
        content: "Choose Mock Host or Mock Admin. Fictional fixture data only.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockEntryPage,
});

function MockEntryPage() {
  const { setPersona } = useMock();
  return (
    <div className="min-h-screen bg-background px-4 py-12 text-foreground md:py-20">
      <div className="mx-auto max-w-4xl space-y-10">
        <div className="space-y-3 text-center">
          <span className="inline-flex items-center gap-1 rounded-full border border-accent px-3 py-1 text-xs font-medium uppercase tracking-wide text-accent">
            <FlaskConical className="h-3 w-3" />
            Demo data
          </span>
          <h1 className="font-display text-4xl">Staff Preview</h1>
          <p className="mx-auto max-w-xl text-muted-foreground">
            Two isolated personas built on fictional fixture data for The Reset Retreat. Nothing
            here reads or writes live retreat records, CRM, payments, email, SMS, or accounts.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col">
            <CardHeader>
              <UserRound className="mb-2 h-8 w-8 text-primary" />
              <CardTitle className="font-display text-2xl">Mock Host</CardTitle>
              <CardDescription>
                The host journey for a Retreat Experience package: dashboard, budget and pricing
                with live headcount recalculation, and an editable four-day calendar.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild className="w-full" onClick={() => setPersona("host")}>
                <Link to="/mock/host">
                  Open Mock Host
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="flex flex-col">
            <CardHeader>
              <ShieldCheck className="mb-2 h-8 w-8 text-primary" />
              <CardTitle className="font-display text-2xl">Mock Admin</CardTitle>
              <CardDescription>
                A thin internal view of the Control Center for the same fictional retreat, with a
                reversible sample task-status edit and the catering and profit math behind it.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button
                asChild
                variant="outline"
                className="w-full"
                onClick={() => setPersona("admin")}
              >
                <Link to="/mock/admin">
                  Open Mock Admin
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
