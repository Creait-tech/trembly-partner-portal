import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, MessageSquare, Plus } from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useMock } from "@/lib/mock/mock-context";
import { RETREAT, type MealType } from "@/lib/mock/fixtures";
import {
  CATERERS,
  EXPERIENCES,
  catererRateFor,
  isQuoteOnly,
  threadById,
  type ExperienceOption,
} from "@/lib/mock/catalogs";
import { MEAL_LABELS } from "@/lib/mock/mock-calc";
import { experiencePricingLabel } from "@/lib/mock/experience-pricing";
import { formatCents } from "@/lib/calculations";

const MEAL_ORDER: MealType[] = ["breakfast", "regular_lunch", "light_lunch", "dinner"];

export const Route = createFileRoute("/mock/design")({
  head: () => ({
    meta: [
      { title: "Build and Design My Retreat — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Self-service design hub for The Reset Retreat. Choose a caterer and add experiences.",
      },
      { property: "og:title", content: "Build and Design My Retreat — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample self-service design hub for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockDesignPage,
});

function MockDesignPage() {
  return (
    <HostChrome>
      <DesignContent />
    </HostChrome>
  );
}

function DesignContent() {
  const { state, setPreferredCatererId, toggleExperience, setComposeTarget } = useMock();
  const navigate = useNavigate();
  const selectedCaterer = state.preferredCatererId
    ? (CATERERS.find((c) => c.id === state.preferredCatererId) ?? null)
    : null;

  function messageCaterer() {
    if (!selectedCaterer) return;
    setComposeTarget({
      threadId: selectedCaterer.threadId,
      prefill: `Hi ${selectedCaterer.name}, I'd like to discuss catering for ${RETREAT.name}.`,
    });
    navigate({ to: "/mock/messages" });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl">Build and Design My Retreat</h1>
        <p className="text-sm text-muted-foreground">
          {RETREAT.name} · {RETREAT.packageName}. Design your retreat at your own pace.
        </p>
      </div>

      <SampleNote>Trembly will confirm availability and pricing.</SampleNote>

      {/* Caterer preference */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Preferred caterer</CardTitle>
          <CardDescription>Choose a caterer you'd like Trembly to reach out to.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CATERERS.map((c) => {
            const selected = state.preferredCatererId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setPreferredCatererId(selected ? null : c.id)}
                aria-pressed={selected}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  selected ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{c.name}</span>
                  {selected ? (
                    <Badge className="gap-1">
                      <Check className="h-3 w-3" />
                      Preference saved
                    </Badge>
                  ) : (
                    <Badge variant="outline">Select</Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>
                <ul className="mt-2 space-y-0.5 text-xs">
                  {MEAL_ORDER.map((mt) => {
                    const rate = catererRateFor(c, mt);
                    return (
                      <li key={mt} className="flex justify-between">
                        <span className="text-muted-foreground">{MEAL_LABELS[mt]}</span>
                        <span className="font-medium">
                          {rate ? `${formatCents(rate.rate_cents)} / diner` : "Quote required"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </button>
            );
          })}
        </CardContent>
        {selectedCaterer && (
          <CardContent className="pt-0">
            <Button size="sm" variant="outline" onClick={messageCaterer}>
              <MessageSquare className="mr-2 h-3.5 w-3.5" />
              Message caterer
            </Button>
          </CardContent>
        )}
      </Card>

      {/* Experiences */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Experiences &amp; add-ons</CardTitle>
          <CardDescription>Add experiences to your retreat.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {EXPERIENCES.map((exp) => (
            <ExperienceCard key={exp.id} exp={exp} />
          ))}
        </CardContent>
      </Card>

      {/* Your selections summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Your selections</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Preferred caterer</span>
            <span className="font-medium">
              {selectedCaterer ? selectedCaterer.name : "Not set"}
            </span>
          </div>
          {state.selectedExperiences.length === 0 ? (
            <p className="text-muted-foreground">No experiences added yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {state.selectedExperiences.map((id) => {
                const exp = EXPERIENCES.find((e) => e.id === id);
                if (!exp) return null;
                return (
                  <li key={id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium">{exp.name}</p>
                      <p className="text-xs text-muted-foreground">{exp.category}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {isQuoteOnly(exp) ? "Requested" : "Preference saved"}
                      </Badge>
                      <Button size="sm" variant="ghost" onClick={() => toggleExperience(id)}>
                        Remove
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm" variant="outline">
              <Link to="/mock/budget">
                View Budget &amp; Pricing
                <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/mock/calendar">
                Open Retreat Calendar
                <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ExperienceCard({ exp }: { exp: ExperienceOption }) {
  const { state, toggleExperience, setComposeTarget } = useMock();
  const navigate = useNavigate();
  const selected = state.selectedExperiences.includes(exp.id);

  function messageContact() {
    if (!exp.threadId) return;
    const t = threadById(exp.threadId);
    const first = t?.who?.split(",")[0] ?? "there";
    setComposeTarget({
      threadId: exp.threadId,
      prefill: `Hi ${first}, I'm interested in ${exp.name} for ${RETREAT.name}.`,
    });
    navigate({ to: "/mock/messages" });
  }

  return (
    <div
      className={`flex flex-col rounded-xl border p-4 transition-colors ${
        selected ? "border-accent bg-accent/10" : "border-border"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{exp.name}</p>
          <p className="text-xs text-muted-foreground">{exp.category}</p>
        </div>
        {selected ? (
          <Badge className="gap-1">
            <Check className="h-3 w-3" />
            {isQuoteOnly(exp) ? "Requested" : "Preference saved"}
          </Badge>
        ) : (
          <Badge variant="outline">Add</Badge>
        )}
      </div>
      <p className="mt-2 flex-1 text-xs text-muted-foreground">{exp.description}</p>
      <div className="mt-2 flex items-center justify-between">
        <Label className="text-xs text-muted-foreground">{experiencePricingLabel(exp)}</Label>
        <Button
          size="sm"
          variant={selected ? "outline" : "default"}
          onClick={() => toggleExperience(exp.id)}
        >
          {selected ? (
            "Remove"
          ) : (
            <>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add
            </>
          )}
        </Button>
      </div>
      {selected && exp.threadId && (
        <Button size="sm" variant="ghost" className="mt-2 w-full" onClick={messageContact}>
          <MessageSquare className="mr-2 h-3.5 w-3.5" />
          Message {threadById(exp.threadId)?.label ?? "contact"}
        </Button>
      )}
    </div>
  );
}
