// Role-aware navigation for the Trembly Bald partner portal.
// One person can hold several roles (a host who is also a vendor), so the menu is built
// from every role they have, grouped into sections. Hiding a link is a convenience only;
// the database rules decide what each person can actually read or change.
import type { AppRole } from "@/lib/auth";

export interface NavItem {
  label: string;
  to: string;
  icon: string; // lucide icon name
}

export interface NavSection {
  title: string | null;
  items: NavItem[];
}

// The complete host-facing workspace. Admins and coordinators see all of this
// so they can view each host's retreat progress and exercise the same tools.
export const HOST_NAV: NavItem[] = [
  { label: "My Retreat Journey", to: "/journey", icon: "Map" },
  { label: "Build My Retreat", to: "/build", icon: "Sparkles" },
  { label: "Retreat Design", to: "/design", icon: "PenLine" },
  { label: "Know Your Ideal Guest", to: "/avatar", icon: "Compass" },
  { label: "Budget & Pricing", to: "/budget", icon: "Calculator" },
  { label: "Profitability Simulator", to: "/simulator", icon: "TrendingUp" },
  { label: "Marketing & Enrollment", to: "/marketing", icon: "Megaphone" },
  { label: "Guests & Rooming", to: "/guests", icon: "Users" },
  { label: "Retreat Calendar", to: "/calendar", icon: "CalendarDays" },
  { label: "Messages", to: "/messages", icon: "MessageSquare" },
  { label: "Resources & Support", to: "/resources", icon: "BookOpen" },
];

export function navSections(roles: AppRole[]): NavSection[] {
  const has = (...r: AppRole[]) => r.some((x) => roles.includes(x));
  const staff = has("admin", "coordinator");
  const sections: NavSection[] = [{ title: null, items: [{ label: "Home", to: "/", icon: "Home" }] }];

  if (staff || has("host", "cohost")) {
    sections.push({ title: "My retreat", items: HOST_NAV });
  }

  const collective: NavItem[] = [];
  if (staff || has("host", "cohost")) {
    collective.push({ label: "Find Vendors", to: "/vendors", icon: "Store" });
    collective.push({ label: "Co-host Network", to: "/cohosts", icon: "Handshake" });
  }
  if (staff || has("host", "cohost", "vendor")) {
    collective.push({ label: "Requests", to: "/requests", icon: "Inbox" });
  }
  if (!staff) {
    collective.push({
      label: has("vendor") ? "My Vendor Profile" : "Become a Vendor",
      to: "/apply/vendor",
      icon: "ClipboardList",
    });
    collective.push({
      label: has("cohost") ? "My Co-host Profile" : "Become a Co-host",
      to: "/apply/cohost",
      icon: "UserPlus",
    });
  }
  sections.push({ title: "Trembly Collective", items: collective });

  if (staff || has("cleaner", "property_ops")) {
    sections.push({
      title: "Property",
      items: [{ label: "Cleaning", to: "/cleaning", icon: "SprayCan" }],
    });
  }

  const more: NavItem[] = [{ label: "Referrals", to: "/referrals", icon: "Gift" }];
  more.push({ label: "My Account", to: "/account", icon: "UserCog" });
  if (staff) more.push({ label: "Admin Control Center", to: "/admin", icon: "Settings" });
  sections.push({ title: "More", items: more });

  return sections;
}

/** Pages a signed-out visitor may open. Everything else sends them to sign in. */
export function isPublicPath(pathname: string): boolean {
  return pathname === "/auth" || pathname.startsWith("/register/");
}
