// Auth context + hook for the Trembly Bald portal.
// Wraps the Cloud (Supabase) browser client and exposes the session and roles.
//
// One login for everyone: hosts, co-hosts, vendors, cleaners, referral partners and the
// Trembly Bald team. What a person can see comes from their roles, which are only ever
// granted on the server: by an invite (claimed on sign-in) or by an approved application.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/lib/db";

export type AppRole =
  | "host"
  | "coordinator"
  | "admin"
  | "finance"
  | "property_ops"
  | "guest_services"
  | "vendor"
  | "cohost"
  | "cleaner"
  | "affiliate";

export interface AuthState {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  loading: boolean;
  fullName: string | null;
}

interface AuthContextValue extends AuthState {
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  hasRole: (...roles: AppRole[]) => boolean;
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadRoles(userId: string | undefined) {
    if (!userId) {
      setRoles([]);
      return;
    }
    // Pick up any invite waiting for this email before reading roles. Failing here must
    // never block sign-in, so errors are ignored and the roles query still runs.
    try {
      await db.rpc("claim_my_invites");
    } catch {
      /* ignore */
    }
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    setRoles((data?.map((r) => r.role as AppRole) ?? []) as AppRole[]);
  }

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      await loadRoles(data.session?.user?.id);
      if (mounted) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      if (event === "TOKEN_REFRESHED") return;
      // Supabase warns against awaiting other client calls inside this callback.
      setTimeout(() => {
        if (mounted) void loadRoles(newSession?.user?.id);
      }, 0);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null;
    const fullName =
      (user?.user_metadata?.["full_name"] as string | undefined) ||
      (user?.email ? (user.email.split("@")[0] ?? null) : null);
    return {
      user,
      session,
      roles,
      loading,
      fullName,
      hasRole: (...wanted) => wanted.some((r) => roles.includes(r)),
      isStaff: roles.includes("admin") || roles.includes("coordinator"),
      signOut: async () => {
        await supabase.auth.signOut();
        setSession(null);
        setRoles([]);
      },
      refresh: async () => {
        const { data } = await supabase.auth.getSession();
        setSession(data.session);
        await loadRoles(data.session?.user?.id);
      },
    };
  }, [session, roles, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** Primary role for the dashboard and the label under the person's name. */
export function primaryRole(roles: AppRole[]): AppRole | null {
  const order: AppRole[] = [
    "admin",
    "coordinator",
    "host",
    "cohost",
    "vendor",
    "cleaner",
    "finance",
    "property_ops",
    "guest_services",
    "affiliate",
  ];
  return order.find((r) => roles.includes(r)) ?? null;
}

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  coordinator: "Coordinator",
  host: "Retreat host",
  cohost: "Co-host",
  vendor: "Vendor partner",
  cleaner: "Cleaning crew",
  finance: "Finance",
  property_ops: "Property operations",
  guest_services: "Guest services",
  affiliate: "Referral partner",
};
