// Role-aware navigation config for the Trembly Bald portal.
import type { AppRole } from "@/lib/auth";

export interface NavItem {
  label: string;
  to: string;
  icon: string; // lucide icon name
}

// The complete host-facing workspace. Admins and coordinators see all of this
// so they can view each host's retreat progress and exercise the same tools.
export const HOST_NAV: NavItem[] = [
  { label: "Home", to: "/", icon: "Home" },
  { label: "My Retreat Journey", to: "/journey", icon: "Map" },
  { label: "Build My Retreat", to: "/build", icon: "Sparkles" },
  { label: "Retreat Design", to: "/design", icon: "PenLine" },
  { label: "Know Your Ideal Guest", to: "/avatar", icon: "Compass" },
  { label: "Budget & Pricing", to: "/budget", icon: "Calculator" },
  { label: "Profitability Simulator", to: "/simulator", icon: "TrendingUp" },
  { label: "Marketing & Enrollment", to: "/marketing", icon: "Megaphone" },
  { label: "Guests & Rooming", to: "/guests", icon: "Users" },
  { label: "Retreat Calendar", to: "/calendar", icon: "CalendarDays" },
  { label: "Resources & Support", to: "/resources", icon: "BookOpen" },
];

// Coordinators get the full host workspace plus the control center.
export const COORD_NAV: NavItem[] = [
  ...HOST_NAV,
  { label: "Admin Control Center", to: "/admin", icon: "Settings" },
];

// Admins get the full host workspace plus the control center.
export const ADMIN_NAV: NavItem[] = [
  ...HOST_NAV,
  { label: "Admin Control Center", to: "/admin", icon: "Settings" },
];

export function navForRole(role: AppRole | null): NavItem[] {
  switch (role) {
    case "admin":
      return ADMIN_NAV;
    case "coordinator":
      return COORD_NAV;
    case "host":
      return HOST_NAV;
    default:
      return HOST_NAV;
  }
}
