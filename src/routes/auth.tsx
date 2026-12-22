import { useState } from "react";
import { createFileRoute, useRouter, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mountain, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Trembly Bald Host Success Portal" },
      {
        name: "description",
        content: "Secure access to the Trembly Bald retreat planning portal.",
      },
      { property: "og:title", content: "Sign in — Trembly Bald Host Success Portal" },
      {
        property: "og:description",
        content: "Secure access to the Trembly Bald retreat planning portal.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const DEMO_EMAIL = "demo@tremblybald.preview";
  const DEMO_PASSWORD = "Preview2026!";

  async function handleDemoLogin() {
    setDemoLoading(true);
    // Try signing in first; if the account doesn't exist yet, sign it up.
    let { error } = await supabase.auth.signInWithPassword({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
    if (error) {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        options: { data: { full_name: "Preview Demo Admin" } },
      });
      if (signUpError) {
        setDemoLoading(false);
        toast.error(signUpError.message);
        return;
      }
      if (!data.session) {
        // Email confirmation may be required — retry sign-in after a brief moment.
        await new Promise((r) => setTimeout(r, 800));
        const { error: retryError } = await supabase.auth.signInWithPassword({
          email: DEMO_EMAIL,
          password: DEMO_PASSWORD,
        });
        error = retryError;
      }
    }
    if (error) {
      setDemoLoading(false);
      toast.error(error.message);
      return;
    }
    // Ensure the demo account has the admin role for the preview.
    await supabase.rpc("grant_demo_admin");
    toast.success("Signed in as demo admin.");
    navigate({ to: "/" });
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    navigate({ to: "/" });
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      navigate({ to: "/" });
    } else {
      toast.success("Account created. Check your email to confirm, then sign in.");
      router.invalidate();
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      ...(redirectTo ? { redirectTo } : {}),
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setResetSent(true);
    toast.success("Password reset link sent — check your email.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-forest to-[oklch(0.18_0.04_152)] px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-terracotta text-white shadow-lg">
            <Mountain className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-cream">Trembly Bald</h1>
          <p className="text-sm text-cream/70">Host Success Portal</p>
        </div>

        <Card className="border-0 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-foreground">Welcome</CardTitle>
            <CardDescription>Sign in to your retreat planning workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="signin">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create account</TabsTrigger>
                <TabsTrigger value="reset">Reset password</TabsTrigger>
              </TabsList>
              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="si-email">Email</Label>
                    <Input
                      id="si-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="si-pass">Password</Label>
                    <Input
                      id="si-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Sign in
                  </Button>
                </form>
              </TabsContent>
              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="su-name">Full name</Label>
                    <Input
                      id="su-name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-email">Email</Label>
                    <Input
                      id="su-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-pass">Password</Label>
                    <Input
                      id="su-pass"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create account
                  </Button>
                </form>
              </TabsContent>
              <TabsContent value="reset">
                {resetSent ? (
                  <div className="space-y-4 pt-2 text-center">
                    <p className="text-sm text-muted-foreground">
                      Password reset link sent. Check your email at{" "}
                      <span className="font-medium text-foreground">{email}</span> for instructions
                      to reset your password.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setResetSent(false);
                        setEmail("");
                      }}
                    >
                      Send another link
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleReset} className="space-y-4 pt-2">
                    <div className="space-y-2">
                      <Label htmlFor="rs-email">Email</Label>
                      <Input
                        id="rs-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                      <p className="text-xs text-muted-foreground">
                        We'll send a secure link to reset your password.
                      </p>
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Send reset link
                    </Button>
                  </form>
                )}
              </TabsContent>
            </Tabs>
            <div className="mt-5 rounded-lg border border-dashed border-border/60 bg-muted/40 p-4 text-center">
              <p className="mb-3 text-xs text-muted-foreground">
                Just exploring? Skip sign-up and preview the full portal as a demo admin.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={demoLoading}
                onClick={handleDemoLogin}
              >
                {demoLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                Preview as demo admin
              </Button>
              <p className="mt-2 text-[11px] text-muted-foreground/70">
                Creates a temporary admin account for this preview only.
              </p>
            </div>
          </CardContent>
        </Card>
        <p className="mt-6 text-center text-xs text-cream/50">
          New accounts are assigned a host role by an administrator after sign-up.
        </p>
      </div>
    </div>
  );
}
