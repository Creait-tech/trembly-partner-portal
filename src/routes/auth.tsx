import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mountain, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Trembly Bald Partner Portal" },
      {
        name: "description",
        content: "One sign-in for Trembly Bald retreat hosts, co-hosts, vendors and crew.",
      },
      { property: "og:title", content: "Sign in — Trembly Bald Partner Portal" },
      {
        property: "og:description",
        content: "One sign-in for Trembly Bald retreat hosts, co-hosts, vendors and crew.",
      },
    ],
  }),
  component: AuthPage,
});

type Notice = { title: string; body: string } | null;

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  // True while the person is choosing a new password after following a reset link.
  const [recovering, setRecovering] = useState(false);

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      setRecovering(true);
    }
    return () => sub.subscription.unsubscribe();
  }, []);

  // Already signed in (or just followed an emailed link): go straight in.
  useEffect(() => {
    if (!authLoading && user && !recovering) void navigate({ to: "/" });
  }, [authLoading, user, recovering, navigate]);

  async function run(action: () => Promise<{ error: { message: string } | null }>) {
    setBusy(true);
    try {
      const { error } = await action();
      if (error) {
        toast.error(error.message);
        return false;
      }
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    await run(() => supabase.auth.signInWithPassword({ email: email.trim(), password }));
  }

  async function handleEmailLink() {
    if (!email.trim()) {
      toast.error("Enter your email first.");
      return;
    }
    const ok = await run(() =>
      supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth` },
      }),
    );
    if (ok) {
      setNotice({
        title: "Check your email",
        body: `If ${email.trim()} has an account, a sign-in link is on its way. It works once and expires in an hour.`,
      });
    }
  }

  async function handleSignUp(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() }, emailRedirectTo: `${origin}/auth` },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data.session) {
      setNotice({
        title: "Confirm your email",
        body: `We sent a confirmation link to ${email.trim()}. Open it to finish creating your account, then come back here to sign in.`,
      });
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${origin}/auth` }),
    );
    if (ok) {
      setNotice({
        title: "Check your email",
        body: `If ${email.trim()} has an account, a link to choose a new password is on its way.`,
      });
    }
  }

  async function handleNewPassword(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() => supabase.auth.updateUser({ password }));
    if (ok) {
      toast.success("Password updated.");
      setRecovering(false);
      void navigate({ to: "/" });
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-forest to-[oklch(0.18_0.04_152)] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-terracotta text-white shadow-lg">
            <Mountain className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-cream">Trembly Bald</h1>
          <p className="text-sm text-cream/70">Partner Portal</p>
        </div>

        <Card className="border-0 shadow-2xl">
          {recovering ? (
            <>
              <CardHeader>
                <CardTitle className="text-foreground">Choose a new password</CardTitle>
                <CardDescription>Then you will be signed in.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleNewPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="np-pass">New password</Label>
                    <Input
                      id="np-pass"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save password
                  </Button>
                </form>
              </CardContent>
            </>
          ) : notice ? (
            <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MailCheck className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl text-foreground">{notice.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{notice.body}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Nothing after a few minutes? Check spam, then try again.
                </p>
              </div>
              <Button variant="outline" onClick={() => setNotice(null)}>
                Back to sign in
              </Button>
            </CardContent>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="text-foreground">Welcome</CardTitle>
                <CardDescription>
                  One sign-in for retreat hosts, co-hosts, vendors and crew.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="signin">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="signin">Sign in</TabsTrigger>
                    <TabsTrigger value="signup">Create account</TabsTrigger>
                    <TabsTrigger value="reset">Forgot password</TabsTrigger>
                  </TabsList>
                  <TabsContent value="signin">
                    <form onSubmit={handleSignIn} className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <Label htmlFor="si-email">Email</Label>
                        <Input
                          id="si-email"
                          type="email"
                          required
                          autoComplete="email"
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
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Sign in
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="w-full"
                        disabled={busy}
                        onClick={handleEmailLink}
                      >
                        Email me a sign-in link instead
                      </Button>
                    </form>
                  </TabsContent>
                  <TabsContent value="signup">
                    <form onSubmit={handleSignUp} className="space-y-4 pt-2">
                      <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
                        Invited by the Trembly Bald team? Use the email your invite was sent to and
                        your retreat or crew tools will be waiting. Vendors and co-hosts can apply
                        right after creating an account.
                      </p>
                      <div className="space-y-2">
                        <Label htmlFor="su-name">Full name</Label>
                        <Input
                          id="su-name"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="su-email">Email</Label>
                        <Input
                          id="su-email"
                          type="email"
                          required
                          autoComplete="email"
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
                          minLength={8}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 8 characters"
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Create account
                      </Button>
                    </form>
                  </TabsContent>
                  <TabsContent value="reset">
                    <form onSubmit={handleReset} className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <Label htmlFor="rs-email">Email</Label>
                        <Input
                          id="rs-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                        <p className="text-xs text-muted-foreground">
                          We will email you a link to choose a new password.
                        </p>
                      </div>
                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Send link
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </>
          )}
        </Card>
        <p className="mt-6 text-center text-xs text-cream/50">
          Trouble signing in? Reply to any email from the Trembly Bald team and we will help.
        </p>
      </div>
    </div>
  );
}
