// Staff Preview chrome. Host and Admin shells are separate. The Host shell has no admin links
// and no staff switching; staff navigation lives only on the Staff Preview entry and the Admin shell.
import { useEffect, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { FlaskConical, RotateCcw } from "lucide-react";
import { useMock } from "@/lib/mock/mock-context";
import type { PersonaId } from "@/lib/mock/fixtures";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function DemoBadge() {
  return (
    <Badge variant="outline" className="gap-1 border-accent text-accent">
      <FlaskConical className="h-3 w-3" />
      Demo data
    </Badge>
  );
}

export function SampleNote({ children }: { children?: ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground">
      {children ?? "Sample estimate · not a quote or contract price"}
    </p>
  );
}

// The persona follows the route family: each shell claims its own persona on mount, so a
// direct link or refresh works and the host shell can never render admin content.
export function PersonaGate({ persona, children }: { persona: PersonaId; children: ReactNode }) {
  const { persona: active, setPersona } = useMock();
  useEffect(() => {
    if (active !== persona) setPersona(persona);
  }, [active, persona, setPersona]);
  if (active !== persona) return null;
  return <>{children}</>;
}

const HOST_NAV: {
  label: string;
  to:
    | "/mock/host"
    | "/mock/journey"
    | "/mock/design"
    | "/mock/budget"
    | "/mock/simulator"
    | "/mock/calendar"
    | "/mock/messages"
    | "/mock/guests"
    | "/mock/resources"
    | null;
}[] = [
  { label: "Home", to: "/mock/host" },
  { label: "Build and Design My Retreat", to: "/mock/design" },
  { label: "Ideal Guest", to: null },
  { label: "Budget & Pricing", to: "/mock/budget" },
  { label: "Profitability Simulator", to: "/mock/simulator" },
  { label: "Marketing & Enrollment", to: null },
  { label: "Guests & Rooming", to: "/mock/guests" },
  { label: "Retreat Calendar", to: "/mock/calendar" },
  { label: "Message Center", to: "/mock/messages" },
  { label: "Resources & Support", to: "/mock/resources" },
];

export function HostChrome({ children }: { children: ReactNode }) {
  const { reset } = useMock();
  return (
    <PersonaGate persona="host">
      <div className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 md:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg">Trembly Bald</span>
            <DemoBadge />
            <span className="text-sm text-muted-foreground">Mock Host · The Reset Retreat</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => reset()}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset demo
          </Button>
        </header>
        <div className="mx-auto grid max-w-7xl gap-6 p-4 md:grid-cols-[220px_1fr] md:p-8">
          <nav
            aria-label="Host navigation"
            className="flex gap-2 overflow-x-auto pb-2 md:flex-col md:overflow-visible md:pb-0"
          >
            {HOST_NAV.map((item) =>
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent/10"
                  activeProps={{
                    className:
                      "whitespace-nowrap rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground",
                  }}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  key={item.label}
                  title="Not included in this preview"
                  className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-muted-foreground/60"
                >
                  {item.label}
                </span>
              ),
            )}
          </nav>
          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </PersonaGate>
  );
}

export function AdminChrome({ children }: { children: ReactNode }) {
  const { reset } = useMock();
  return (
    <PersonaGate persona="admin">
      <div className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 md:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg">Control Center</span>
            <DemoBadge />
            <span className="text-sm text-muted-foreground">
              Mock Admin · fixture view of The Reset Retreat
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/mock">Staff Preview</Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => reset()}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset demo
            </Button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">{children}</main>
      </div>
    </PersonaGate>
  );
}
