import { createFileRoute } from "@tanstack/react-router";
import { PartnerDirectory } from "@/components/partner-directory";

export const Route = createFileRoute("/cohosts")({
  head: () => ({
    meta: [
      { title: "Co-host Network — Trembly Bald" },
      { name: "description", content: "Approved retreat leaders and facilitators who are open to teaming up. Send a request to start a conversation." },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">Co-host Network</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Approved retreat leaders and facilitators who are open to teaming up. Send a request to start a conversation.</p>
      </div>
      <PartnerDirectory kind="cohost" />
    </div>
  );
}
