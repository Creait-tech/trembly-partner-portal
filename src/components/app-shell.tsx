import { useState, type ReactNode } from "react";
import { Link, useRouterState, useRouter } from "@tanstack/react-router";
import { useAuth, primaryRole } from "@/lib/auth";
import { navForRole, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { Menu, LogOut, Mountain, ChevronRight, FlaskConical } from "lucide-react";

// Shared empty search value: none of the app's routes declare search params.
const NO_SEARCH = {} as never;
const NO_PARAMS = {} as never;

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
        return (
          <Link
            key={item.to}
            to={item.to}
            search={NO_SEARCH}
            params={NO_PARAMS}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary/15 text-sidebar-primary-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full transition-colors",
                active
                  ? "bg-sidebar-primary"
                  : "bg-transparent group-hover:bg-sidebar-foreground/40",
              )}
            />
            {item.label}
            {active && <ChevronRight className="ml-auto h-4 w-4 opacity-60" />}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBrand() {
  return (
    <div className="flex items-center gap-2.5 px-4 py-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Mountain className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <p className="font-display text-base font-semibold text-sidebar-foreground">Trembly Bald</p>
        <p className="text-[11px] uppercase tracking-wider text-sidebar-foreground/60">
          Host Success Portal
        </p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, roles, fullName, signOut } = useAuth();
  const role = primaryRole(roles);
  const items = navForRole(role);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.navigate({ to: "/auth" });
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <SidebarBrand />
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <NavLinks items={items} />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <div className="mb-2 truncate px-2 text-sm font-medium text-sidebar-foreground">
            {fullName ?? user?.email}
          </div>
          <div className="mb-3 px-2 text-[11px] uppercase tracking-wider text-sidebar-foreground/50">
            {role ?? "guest"}
          </div>
          {import.meta.env["DEV"] && (role === "admin" || role === "coordinator") && (
            <Link
              to="/mock"
              search={NO_SEARCH}
              className="mb-2 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Staff Preview
            </Link>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="fixed left-4 top-4 z-40 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SidebarBrand />
          <div className="flex-1 overflow-y-auto px-3 pb-4">
            <NavLinks items={items} onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="border-t border-sidebar-border p-3">
            <div className="mb-2 truncate px-2 text-sm font-medium text-sidebar-foreground">
              {fullName ?? user?.email}
            </div>
            {import.meta.env["DEV"] && (role === "admin" || role === "coordinator") && (
              <Link
                to="/mock"
                search={NO_SEARCH}
                onClick={() => setMobileOpen(false)}
                className="mb-2 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Staff Preview
              </Link>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 px-4 py-6 pt-16 lg:px-8 lg:pt-8">{children}</main>
      </div>

      <Toaster position="top-right" richColors />
    </div>
  );
}
