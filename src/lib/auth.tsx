// Auth context + hook for the Trembly Bald portal.
// Wraps the Cloud (Supabase) browser client and exposes the session, profile, and roles.
//
// PREVIEW MODE: auth is temporarily bypassed. When there is no signed-in user
// we silently auto-sign-in a preview admin so the app loads straight onto the
// dashboard with working data. The sign-in screen will be re-enabled as the
// final pre-launch step.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { isMockPath } from "@/lib/mock/paths";

export type AppRole =
  "host" | "coordinator" | "admin" | "finance" | "property_ops" | "guest_services";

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
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PREVIEW_EMAIL = "demo@tremblybald.preview";
const PREVIEW_PASSWORD = "Preview2026!";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadRoles(userId: string | undefined) {
    if (!userId) {
      setRoles([]);
      return;
    }
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    setRoles(data?.map((r) => r.role as AppRole) ?? []);
  }

  // Silently sign in the preview admin so the app boots straight into the
  // dashboard with a working session (RLS needs a real session).
  async function ensurePreviewSession() {
    const { data } = await supabase.auth.signInWithPassword({
      email: PREVIEW_EMAIL,
      password: PREVIEW_PASSWORD,
    });
    if (!data.session) {
      const { data: signUp } = await supabase.auth.signUp({
        email: PREVIEW_EMAIL,
        password: PREVIEW_PASSWORD,
        options: { data: { full_name: "Preview Admin" } },
      });
      if (signUp.session) {
        await supabase.rpc("grant_demo_admin");
        return signUp.session;
      }
      // Retry sign-in after sign-up if no session came back.
      const retry = await supabase.auth.signInWithPassword({
        email: PREVIEW_EMAIL,
        password: PREVIEW_PASSWORD,
      });
      if (retry.data.session) await supabase.rpc("grant_demo_admin");
      return retry.data.session ?? null;
    }
    return data.session;
  }

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      let active = data.session;
      // Staff Preview (/mock) never triggers the preview account sign-in.
      if (!active && !isMockPath(window.location.pathname)) {
        active = await ensurePreviewSession();
      }
      setSession(active);
      await loadRoles(active?.user?.id);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      await loadRoles(newSession?.user?.id);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null;
    const fullName =
      (user?.user_metadata?.["full_name"] as string) ??
      (user?.email ? user.email.split("@")[0] : null);
    return {
      user,
      session,
      roles,
      loading,
      fullName,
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

/** Primary role for nav/dashboard rendering (admin > coordinator > host > staff). */
export function primaryRole(roles: AppRole[]): AppRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("coordinator")) return "coordinator";
  if (roles.includes("host")) return "host";
  if (roles.includes("finance")) return "finance";
  if (roles.includes("property_ops")) return "property_ops";
  if (roles.includes("guest_services")) return "guest_services";
  return null;
}
