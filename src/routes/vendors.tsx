import { createFileRoute } from "@tanstack/react-router";
import { PartnerDirectory } from "@/components/partner-directory";

export const Route = createFileRoute("/vendors")({
  head: () => ({
    meta: [
      { title: "Find Vendors — Trembly Bald" },
      { name: "description", content: "Caterers, wellness practitioners, photographers and other pros the Trembly Bald team has approved. Send an inquiry and they reply here." },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">Find Vendors</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Caterers, wellness practitioners, photographers and other pros the Trembly Bald team has approved. Send an inquiry and they reply here.</p>
      </div>
      <PartnerDirectory kind="vendor" />
    </div>
  );
}
