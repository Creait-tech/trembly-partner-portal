import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";
import { EventsManager } from "@/components/admin/events-manager";
import { ServicesManager } from "@/components/admin/services-manager";
import { CateringManager } from "@/components/admin/catering-manager";
import { AccommodationManager, EquipmentManager } from "@/components/admin/property-managers";
import { VendorsManager, PackagesManager } from "@/components/admin/vendor-package-managers";
import { PoliciesManager, ResourcesManager } from "@/components/admin/policy-resource-managers";
import { PeopleManager } from "@/components/admin/people-manager";
import { ApplicationsManager } from "@/components/admin/applications-manager";
import { RetreatSetup } from "@/components/admin/retreat-setup";
import { SettingsManager } from "@/components/admin/settings-manager";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Same development-only guard used by the /mock Staff Preview route.
const NO_SEARCH = {} as never;

const TABS = [
  { key: "people", label: "People" },
  { key: "applications", label: "Applications" },
  { key: "events", label: "Retreats" },
  { key: "setup", label: "Booking & payments" },
  { key: "services", label: "Services" },
  { key: "catering", label: "Catering" },
  { key: "packages", label: "Packages" },
  { key: "property", label: "Property" },
  { key: "equipment", label: "Equipment" },
  { key: "vendors", label: "Vendors" },
  { key: "policies", label: "Policies" },
  { key: "resources", label: "Resources" },
  { key: "settings", label: "Settings" },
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
  const [tab, setTab] = useState<TabKey>("people");
  const { isStaff } = useAuth();
  if (!isStaff) {
    return <p className="py-20 text-center text-sm text-muted-foreground">This area is for the Trembly Bald team.</p>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">Control Center</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            People, applications, retreats, payments and the catalogs behind every retreat.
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

      <div className="min-w-0 overflow-x-auto">
      {tab === "people" && <PeopleManager />}
      {tab === "applications" && <ApplicationsManager />}
      {tab === "events" && <EventsManager />}
      {tab === "setup" && <RetreatSetup />}
      {tab === "settings" && <SettingsManager />}
      {tab === "services" && <ServicesManager />}
      {tab === "catering" && <CateringManager />}
      {tab === "packages" && <PackagesManager />}
      {tab === "property" && <AccommodationManager />}
      {tab === "equipment" && <EquipmentManager />}
      {tab === "vendors" && <VendorsManager />}
      {tab === "policies" && <PoliciesManager />}
      {tab === "resources" && <ResourcesManager />}
      </div>
    </div>
  );
}
