import { createFileRoute, Outlet } from "@tanstack/react-router";
import { MockProvider } from "@/lib/mock/mock-context";

export const Route = createFileRoute("/mock")({
  head: () => ({
    meta: [
      { title: "Staff Preview — Trembly Bald (fictional fixture data)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Fictional fixture preview of the Trembly Bald host and admin views. No live data.",
      },
      { property: "og:title", content: "Staff Preview — Trembly Bald" },
      { property: "og:description", content: "Fictional fixture preview. No live data." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockLayout,
});

function MockLayout() {
  // Staff Preview exists only in the development preview. Published builds render nothing here.
  if (!import.meta.env["DEV"]) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
        <p className="text-muted-foreground">
          The Staff Preview is not available in published builds.
        </p>
      </div>
    );
  }
  return (
    <MockProvider>
      <Outlet />
    </MockProvider>
  );
}
