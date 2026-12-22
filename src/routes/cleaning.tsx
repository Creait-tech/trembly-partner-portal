import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { db, must, errorMessage, type Cabin, type ChecklistLine, type CleaningReport, type Profile, type Turnover } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cleaning")({
  head: () => ({
    meta: [
      { title: "Cleaning — Trembly Bald" },
      { name: "description", content: "Cabin turnovers: what to clean, when, and the checklist for each." },
    ],
  }),
  component: CleaningPage,
});

const STATUS: Record<Turnover["status"], string> = {
  scheduled: "To do",
  in_progress: "In progress",
  done: "Done",
  issue: "Needs attention",
};
const OPEN = "open";

function CleaningPage() {
  const { user, isStaff } = useAuth();
  const qc = useQueryClient();
  const key = ["turnovers"];
  const [showDone, setShowDone] = useState(false);

  const { data: turnovers = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: () =>
      must<Turnover[]>(
        db.from("portal_turnovers").select("*, cabin:portal_cabins(name)").order("service_date").order("created_at"),
      ),
    refetchInterval: 60_000,
  });
  const { data: cabins = [] } = useQuery({
    queryKey: ["cabins"],
    queryFn: () => must<Cabin[]>(db.from("portal_cabins").select("*").eq("active", true).order("sort_order")),
    staleTime: 5 * 60_000,
  });
  const { data: crew = [] } = useQuery({
    queryKey: ["cleaning-crew"],
    enabled: isStaff,
    queryFn: async () => {
      const roles = await must<{ user_id: string }[]>(
        db.from("user_roles").select("user_id").in("role", ["cleaner", "property_ops"]),
      );
      const ids = [...new Set(roles.map((r) => r.user_id))];
      if (ids.length === 0) return [] as Profile[];
      return must<Profile[]>(db.from("portal_profiles").select("*").in("user_id", ids));
    },
  });

  const onError = (e: unknown) => toast.error(errorMessage(e));
  const refresh = () => qc.invalidateQueries({ queryKey: key });

  const patch = useMutation({
    mutationFn: async ({ id, fields }: { id: string; fields: Partial<Turnover> }) => {
      await must(db.from("portal_turnovers").update(fields).eq("id", id).select("id"));
    },
    onMutate: async ({ id, fields }) => {
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData<Turnover[]>(key, (old) => (old ?? []).map((t) => (t.id === id ? { ...t, ...fields } : t)));
    },
    onError,
    onSettled: () => void refresh(),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      await must(db.from("portal_turnovers").delete().eq("id", id).select("id"));
    },
    onSuccess: () => void refresh(),
    onError,
  });

  if (isLoading || !user) return null;
  const today = format(new Date(), "yyyy-MM-dd");
  const active = turnovers.filter((t) => t.status !== "done");
  const done = turnovers.filter((t) => t.status === "done").reverse().slice(0, 30);
  const nameOf = (id: string | null) => (id ? (crew.find((c) => c.user_id === id)?.full_name ?? "Assigned") : "Open");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">Cleaning</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {isStaff
            ? "Schedule cabin turnovers, assign them, and see what is done."
            : "Your cabin turnovers. Tick the checklist as you go, then mark the cabin done."}
        </p>
      </div>

      {isStaff && <NewTurnover cabins={cabins} crew={crew} onCreated={() => void refresh()} />}

      {active.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No cabins waiting to be cleaned.
          </CardContent>
        </Card>
      ) : (
        active.map((t) => {
          const mine = t.assigned_to === user.id;
          const canWork = mine || isStaff;
          const ticked = t.checklist.filter((c) => c.done).length;
          const overdue = t.service_date < today;
          const setChecklist = (checklist: ChecklistLine[]) =>
            patch.mutate({
              id: t.id,
              fields: { checklist, ...(t.status === "scheduled" ? { status: "in_progress" as const } : {}) },
            });
          return (
            <Card key={t.id} className={cn(t.status === "issue" && "border-destructive")}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="font-display text-xl">{t.cabin?.name ?? "Cabin"}</CardTitle>
                    <CardDescription>
                      {format(parseISO(t.service_date), "EEEE, MMMM d")}
                      {t.ready_by && ` · ready by ${t.ready_by.slice(0, 5)}`}
                      {isStaff && ` · ${nameOf(t.assigned_to)}`}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {overdue && <Badge variant="destructive">Overdue</Badge>}
                    <Badge variant={t.status === "issue" ? "destructive" : "secondary"}>{STATUS[t.status]}</Badge>
                    {isStaff && (
                      <Button size="sm" variant="ghost" aria-label="Delete job" onClick={() => window.confirm("Delete this cleaning job?") && remove.mutate(t.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {t.notes && <p className="rounded-lg bg-muted/60 p-3 text-sm">{t.notes}</p>}
                {!t.assigned_to && !isStaff ? (
                  <Button onClick={() => patch.mutate({ id: t.id, fields: { assigned_to: user.id } })}>Take this cabin</Button>
                ) : (
                  <>
                    <ul className="space-y-2.5">
                      {t.checklist.map((line, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <Checkbox
                            id={`${t.id}-${i}`}
                            className="mt-0.5 h-5 w-5"
                            checked={line.done}
                            disabled={!canWork}
                            onCheckedChange={(v) => setChecklist(t.checklist.map((c, j) => (j === i ? { ...c, done: v === true } : c)))}
                          />
                          <Label htmlFor={`${t.id}-${i}`} className={cn("font-normal leading-snug", line.done && "text-muted-foreground line-through")}>
                            {line.label}
                          </Label>
                        </li>
                      ))}
                    </ul>
                    {canWork && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          disabled={ticked < t.checklist.length}
                          onClick={() => patch.mutate({ id: t.id, fields: { status: "done", completed_at: new Date().toISOString() } })}
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Mark cabin done
                        </Button>
                        <span className="text-xs text-muted-foreground">{ticked} of {t.checklist.length} ticked</span>
                      </div>
                    )}
                    {canWork && <ReportForm turnover={t} onSent={() => patch.mutate({ id: t.id, fields: { status: "issue" } })} />}
                  </>
                )}
              </CardContent>
            </Card>
          );
        })
      )}

      {isStaff && <OpenReports />}

      {done.length > 0 && (
        <div>
          <Button variant="ghost" size="sm" onClick={() => setShowDone((v) => !v)}>
            {showDone ? "Hide" : "Show"} finished cabins ({done.length})
          </Button>
          {showDone && (
            <ul className="mt-2 divide-y divide-border/60 rounded-lg border border-border text-sm">
              {done.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                  <span>{t.cabin?.name} · {format(parseISO(t.service_date), "MMM d")}</span>
                  <span className="text-xs text-muted-foreground">
                    {t.completed_at ? `Done ${format(parseISO(t.completed_at), "MMM d, h:mm a")}` : "Done"}
                    {isStaff && ` · ${nameOf(t.assigned_to)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function NewTurnover({ cabins, crew, onCreated }: { cabins: Cabin[]; crew: Profile[]; onCreated: () => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [readyBy, setReadyBy] = useState("");
  const [assignee, setAssignee] = useState(OPEN);
  const [notes, setNotes] = useState("");
  const sleeping = cabins.filter((c) => c.sleeps_guests);

  const create = useMutation({
    mutationFn: async () => {
      await must(
        db.from("portal_turnovers").insert(
          picked.map((cabin_id) => ({
            cabin_id,
            service_date: date,
            ready_by: readyBy || null,
            assigned_to: assignee === OPEN ? null : assignee,
            notes: notes.trim() || null,
          })),
        ).select("id"),
      );
    },
    onSuccess: () => {
      toast.success(`${picked.length} cleaning job${picked.length === 1 ? "" : "s"} scheduled.`);
      setPicked([]);
      setNotes("");
      onCreated();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">Schedule cleaning</CardTitle>
        <CardDescription>Pick the cabins and the day. Each cabin becomes its own job with the standard checklist.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {sleeping.map((c) => {
            const on = picked.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(on ? picked.filter((p) => p !== c.id) : [...picked, c.id])}
                className={cn("rounded-full border px-3 py-1.5 text-sm", on ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}
              >
                {c.name}
              </button>
            );
          })}
          <Button variant="ghost" size="sm" onClick={() => setPicked(picked.length === sleeping.length ? [] : sleeping.map((c) => c.id))}>
            {picked.length === sleeping.length ? "Clear" : "All cabins"}
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="t-date">Day</Label>
            <Input id="t-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-ready">Ready by</Label>
            <Input id="t-ready" type="time" value={readyBy} onChange={(e) => setReadyBy(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-who">Who</Label>
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger id="t-who"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={OPEN}>Open: any crew member can take it</SelectItem>
                {crew.map((c) => <SelectItem key={c.user_id} value={c.user_id}>{c.full_name ?? c.email ?? "Crew member"}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="t-notes">Notes for the crew</Label>
          <Input id="t-notes" value={notes} placeholder="Guests arrive at 4 pm. Extra towels in The Lodge." onChange={(e) => setNotes(e.target.value)} />
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending || picked.length === 0 || !date}>
          <Plus className="mr-1 h-4 w-4" /> Schedule {picked.length || ""} job{picked.length === 1 ? "" : "s"}
        </Button>
        {crew.length === 0 && (
          <p className="text-xs text-muted-foreground">
            No crew members yet. Invite cleaners from Admin Control Center, People.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function ReportForm({ turnover, onSent }: { turnover: Turnover; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<CleaningReport["kind"]>("damage");
  const [note, setNote] = useState("");
  const send = useMutation({
    mutationFn: async () => {
      await must(
        db.from("cleaning_reports")
          .insert({ turnover_id: turnover.id, cabin_id: turnover.cabin_id, kind, note: note.trim() })
          .select("id"),
      );
    },
    onSuccess: () => {
      toast.success("Sent to the team.");
      setNote("");
      setOpen(false);
      if (kind === "damage") onSent();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <AlertTriangle className="mr-2 h-4 w-4" /> Report a problem or low supplies
      </Button>
    );
  }
  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <Select value={kind} onValueChange={(v) => setKind(v as CleaningReport["kind"])}>
        <SelectTrigger className="w-56" aria-label="What kind of report"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="damage">Something broken or damaged</SelectItem>
          <SelectItem value="supplies">Supplies running low</SelectItem>
          <SelectItem value="other">Something else</SelectItem>
        </SelectContent>
      </Select>
      <Textarea rows={2} value={note} maxLength={2000} aria-label="What did you find" placeholder="What did you find?" onChange={(e) => setNote(e.target.value)} />
      <div className="flex gap-2">
        <Button size="sm" disabled={send.isPending || !note.trim()} onClick={() => send.mutate()}>Send</Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}

function OpenReports() {
  const qc = useQueryClient();
  const key = ["cleaning-reports"];
  const { data: reports = [] } = useQuery({
    queryKey: key,
    queryFn: () =>
      must<CleaningReport[]>(
        db.from("cleaning_reports").select("*, cabin:portal_cabins(name)").eq("status", "open").order("created_at", { ascending: false }),
      ),
    refetchInterval: 60_000,
  });
  const resolve = useMutation({
    mutationFn: async (id: string) => {
      await must(db.from("cleaning_reports").update({ status: "resolved" }).eq("id", id).select("id"));
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(errorMessage(e)),
  });
  if (reports.length === 0) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-lg">Reports from the crew</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border/60 text-sm">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="font-medium">
                  {r.cabin?.name ?? "Property"} · {{ damage: "Damage", supplies: "Supplies", other: "Other" }[r.kind]}
                </p>
                <p className="whitespace-pre-wrap text-muted-foreground">{r.note}</p>
                <p className="text-xs text-muted-foreground">{format(parseISO(r.created_at), "MMM d, h:mm a")}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => resolve.mutate(r.id)}>Mark handled</Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
