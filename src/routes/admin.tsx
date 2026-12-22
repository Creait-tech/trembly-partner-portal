import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";
import { EventsManager } from "@/components/admin/events-manager";
import { ServicesManager } from "@/components/admin/services-manager";
import { CateringManager } from "@/components/admin/catering-manager";
import { AccommodationManager, EquipmentManager } from "@/components/admin/property-managers";
import { VendorsManager, PackagesManager } from "@/components/admin/vendor-package-managers";
import { PoliciesManager, ResourcesManager } from "@/components/admin/policy-resource-managers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Same development-only guard used by the /mock Staff Preview route.
const NO_SEARCH = {} as never;

const TABS = [
  { key: "events", label: "Events" },
  { key: "services", label: "Services" },
  { key: "catering", label: "Catering" },
  { key: "packages", label: "Packages" },
  { key: "property", label: "Property" },
  { key: "equipment", label: "Equipment" },
  { key: "vendors", label: "Vendors" },
  { key: "policies", label: "Policies" },
  { key: "resources", label: "Resources" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Control Center — Trembly Bald" },
      {
        name: "description",
        content:
          "Centralized administrative control center for services, pricing, packages, property, vendors, policies and resources.",
      },
      { property: "og:title", content: "Admin Control Center — Trembly Bald" },
      {
        property: "og:description",
        content:
          "Centralized administrative control center for services, pricing, packages, property, vendors, policies and resources.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [tab, setTab] = useState<TabKey>("events");

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">Control Center</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the centralized catalogs, pricing, packages, property, vendors, policies and
            resources that power every retreat workspace.
          </p>
        </div>
        {import.meta.env["DEV"] && (
          <div className="flex flex-col items-end gap-1">
            <Button asChild variant="outline">
              <Link to="/mock" search={NO_SEARCH}>
                <FlaskConical className="mr-2 h-4 w-4" />
                Staff Preview
              </Link>
            </Button>
            <span className="text-[11px] text-muted-foreground">Try Mock Host or Mock Admin</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              tab === t.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "events" && <EventsManager />}
      {tab === "services" && <ServicesManager />}
      {tab === "catering" && <CateringManager />}
      {tab === "packages" && <PackagesManager />}
      {tab === "property" && <AccommodationManager />}
      {tab === "equipment" && <EquipmentManager />}
      {tab === "vendors" && <VendorsManager />}
      {tab === "policies" && <PoliciesManager />}
      {tab === "resources" && <ResourcesManager />}
    </div>
  );
}
