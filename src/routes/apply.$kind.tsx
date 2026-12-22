import { createFileRoute, notFound } from "@tanstack/react-router";
import { ApplicationWizard } from "@/components/application-wizard";
import type { ApplicationKind } from "@/lib/db";

export const Route = createFileRoute("/apply/$kind")({
  params: {
    parse: (p: { kind: string }) => {
      if (p.kind !== "vendor" && p.kind !== "cohost") throw notFound();
      return { kind: p.kind as ApplicationKind };
    },
    stringify: (p: { kind: ApplicationKind }) => ({ kind: p.kind }),
  },
  head: () => ({
    meta: [
      { title: "Trembly Collective application — Trembly Bald" },
      { name: "description", content: "Apply to work with Trembly Bald retreat hosts as a vendor or co-host." },
    ],
  }),
  component: ApplyPage,
});

const COPY: Record<ApplicationKind, { title: string; intro: string }> = {
  vendor: {
    title: "Vendor partner profile",
    intro:
      "Caterers, wellness practitioners, photographers, guides and other pros that retreat hosts can book. Fill this in once. After the team approves it, hosts find you in the Trembly Collective directory.",
  },
  cohost: {
    title: "Co-host profile",
    intro:
      "Retreat leaders and facilitators who want to team up. After the team approves your profile, other hosts can find you and send a request to work together.",
  },
};

function ApplyPage() {
  const { kind } = Route.useParams();
  const copy = COPY[kind];
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">{copy.title}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{copy.intro}</p>
      </div>
      <ApplicationWizard key={kind} kind={kind} />
    </div>
  );
}
