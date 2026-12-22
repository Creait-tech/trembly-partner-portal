// People: invite someone by email with a role, see open invites, see who has which role.
// A role is only ever granted when the invited person signs in with that confirmed email.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Trash2, UserPlus } from "lucide-react";
import { db, must, errorMessage, type Invite, type Profile, type RetreatEvent } from "@/lib/db";
import { ROLE_LABELS, useAuth, type AppRole } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NONE = "none";
const INVITABLE: { role: AppRole; hint: string; adminOnly?: boolean }[] = [
  { role: "host", hint: "A retreat leader. Pick their retreat so they see it right away." },
  { role: "cleaner", hint: "Sees the cleaning schedule and checklists only." },
  { role: "vendor", hint: "Skips the application. Use for vendors you already work with." },
  { role: "cohost", hint: "Skips the application. Use for co-hosts you already know." },
  { role: "affiliate", hint: "Shows the Referrals page first." },
  { role: "coordinator", hint: "Team member who can manage retreats and partners.", adminOnly: true },
  { role: "admin", hint: "Full control, including people and settings.", adminOnly: true },
];

export function PeopleManager() {
  const { hasRole, user } = useAuth();
  const isAdmin = hasRole("admin");
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("host");
  const [eventId, setEventId] = useState(NONE);
  const [note, setNote] = useState("");

  const { data: invites = [] } = useQuery({
    queryKey: ["invites"],
    queryFn: () => must<Invite[]>(db.from("invites").select("*").order("created_at", { ascending: false })),
  });
  const { data: events = [] } = useQuery({
    queryKey: ["admin-events-lite"],
    queryFn: () => must<RetreatEvent[]>(db.from("retreat_events").select("*").order("arrival_date")),
  });
  const { data: people = [] } = useQuery({
    queryKey: ["people"],
    queryFn: async () => {
      const [roles, profiles] = await Promise.all([
        must<{ user_id: string; role: AppRole }[]>(db.from("user_roles").select("user_id, role")),
        must<Profile[]>(db.from("portal_profiles").select("*")),
      ]);
      const byUser = new Map<string, AppRole[]>();
      for (const r of roles) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.role]);
      return [...byUser.entries()]
        .map(([id, rs]) => ({ id, roles: rs, profile: profiles.find((p) => p.user_id === id) ?? null }))
        .sort((a, b) => (a.profile?.full_name ?? a.profile?.email ?? "").localeCompare(b.profile?.full_name ?? b.profile?.email ?? ""));
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["invites"] });
    void qc.invalidateQueries({ queryKey: ["people"] });
  };
  const onError = (e: unknown) => toast.error(errorMessage(e));

  const invite = useMutation({
    mutationFn: async () => {
      await must(
        db.from("invites")
          .insert({
            email: email.trim().toLowerCase(),
            role,
            event_id: role === "host" && eventId !== NONE ? eventId : null,
            note: note.trim() || null,
          })
          .select("id"),
      );
    },
    onSuccess: () => {
      toast.success("Invite saved. Send them the portal link and ask them to create an account with this email.");
      setEmail("");
      setNote("");
      refresh();
    },
    onError,
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      await must(db.from("invites").delete().eq("id", id).select("id"));
    },
    onSuccess: refresh,
    onError,
  });
  const revoke = useMutation({
    mutationFn: async (a: { user: string; role: AppRole }) => {
      const { error } = await db.rpc("revoke_role", { _user: a.user, _role: a.role });
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
    onError,
  });

  const open = invites.filter((i) => !i.claimed_at);
  const options = INVITABLE.filter((o) => isAdmin || !o.adminOnly);
  const portalUrl = typeof window === "undefined" ? "" : `${window.location.origin}/auth`;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Invite someone</CardTitle>
          <CardDescription>
            Add their email and what they are. When they create an account with that same email, the portal opens to the right
            screens. Nothing is emailed from here yet, so send them this link yourself: <span className="font-medium text-foreground">{portalUrl}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="inv-email">Email</Label>
              <Input id="inv-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-role">They are a</Label>
              <Select value={role} onValueChange={(v) => setRole(v as AppRole)}>
                <SelectTrigger id="inv-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {options.map((o) => <SelectItem key={o.role} value={o.role}>{ROLE_LABELS[o.role]}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{options.find((o) => o.role === role)?.hint}</p>
            </div>
          </div>
          {role === "host" && (
            <div className="space-y-2">
              <Label htmlFor="inv-event">Their retreat</Label>
              <Select value={eventId} onValueChange={setEventId}>
                <SelectTrigger id="inv-event"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>No retreat yet</SelectItem>
                  {events.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {events.length === 0 && <p className="text-xs text-muted-foreground">Create the retreat first under Retreats, then invite the host to it.</p>}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="inv-note">Note for yourself (optional)</Label>
            <Input id="inv-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <Button onClick={() => invite.mutate()} disabled={invite.isPending || !/^\S+@\S+\.\S+$/.test(email.trim())}>
            <UserPlus className="mr-2 h-4 w-4" /> Save invite
          </Button>
        </CardContent>
      </Card>

      {open.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Waiting to sign in ({open.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border/60 text-sm">
              {open.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="font-medium">{i.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {ROLE_LABELS[i.role as AppRole] ?? i.role}
                      {i.event_id && ` · ${events.find((e) => e.id === i.event_id)?.name ?? "retreat"}`}
                      {` · invited ${format(parseISO(i.created_at), "MMM d")}`}
                      {i.note && ` · ${i.note}`}
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" aria-label="Cancel invite" onClick={() => cancel.mutate(i.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">People with access ({people.length})</CardTitle>
          <CardDescription>Click the x on a role to remove it. The person keeps their sign-in but loses those screens.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60 text-sm">
            {people.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="font-medium">{p.profile?.full_name ?? p.profile?.email ?? "Unnamed"}</p>
                  <p className="text-xs text-muted-foreground">
                    {[p.profile?.email, p.profile?.phone, p.profile?.business_name].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {p.roles.map((r) => {
                    const locked = (p.id === user?.id && r === "admin") || ((r === "admin" || r === "coordinator") && !isAdmin);
                    return (
                      <Badge key={r} variant="secondary" className="gap-1">
                        {ROLE_LABELS[r]}
                        {!locked && (
                          <button
                            type="button"
                            aria-label={`Remove ${ROLE_LABELS[r]} from ${p.profile?.full_name ?? "this person"}`}
                            onClick={() => window.confirm(`Remove ${ROLE_LABELS[r]} access?`) && revoke.mutate({ user: p.id, role: r })}
                          >
                            ×
                          </button>
                        )}
                      </Badge>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
