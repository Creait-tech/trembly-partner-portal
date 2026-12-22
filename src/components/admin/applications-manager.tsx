// Review vendor and co-host applications: read everything, see documents, decide.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { db, must, errorMessage, type ApplicationStatus, type PartnerApplication, type PartnerDocument, type Profile } from "@/lib/db";
import { STATUS_COPY, stepsFor, visibleFields, serviceLines, stringList } from "@/lib/application-forms";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const FILTERS: { key: string; label: string; match: (a: PartnerApplication) => boolean }[] = [
  { key: "todo", label: "Needs review", match: (a) => a.status === "submitted" || a.status === "under_review" || (a.status === "approved" && a.has_pending_changes) },
  { key: "approved", label: "Approved", match: (a) => a.status === "approved" },
  { key: "waiting", label: "Waiting on them", match: (a) => a.status === "changes_requested" || a.status === "draft" },
  { key: "closed", label: "Declined or paused", match: (a) => a.status === "declined" || a.status === "suspended" },
];

interface LogRow { id: string; action: string; note: string | null; created_at: string }

export function ApplicationsManager() {
  const [filter, setFilter] = useState("todo");
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: apps = [], isLoading } = useQuery({
    queryKey: ["admin-applications"],
    queryFn: () => must<PartnerApplication[]>(db.from("partner_applications").select("*").order("updated_at", { ascending: false })),
    refetchInterval: 60_000,
  });
  const current = FILTERS.find((f) => f.key === filter) ?? FILTERS[0]!;
  const shown = apps.filter(current.match);
  const open = apps.find((a) => a.id === openId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const n = apps.filter(f.match).length;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                filter === f.key ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground",
              )}
            >
              {f.label} ({n})
            </button>
          );
        })}
      </div>
      {isLoading ? null : shown.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">Nothing here.</CardContent>
        </Card>
      ) : (
        <ul className="divide-y divide-border/60 rounded-lg border border-border bg-card text-sm">
          {shown.map((a) => (
            <li key={a.id}>
              <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-muted/50" onClick={() => setOpenId(a.id)}>
                <div className="min-w-0">
                  <p className="font-medium">{a.display_name ?? "Unnamed application"}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.kind === "vendor" ? `Vendor · ${a.primary_category ?? "no category"}` : "Co-host"}
                    {a.reference && ` · ${a.reference}`}
                    {a.submitted_at && ` · sent ${format(parseISO(a.submitted_at), "MMM d")}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {a.has_pending_changes && a.status === "approved" && <Badge variant="outline">Edited profile</Badge>}
                  {a.insurance_expires_on && a.insurance_expires_on < format(new Date(), "yyyy-MM-dd") && <Badge variant="destructive">Insurance expired</Badge>}
                  <Badge variant="secondary">{STATUS_COPY[a.status]?.label ?? a.status}</Badge>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <ReviewDialog app={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function show(v: unknown): string {
  if (Array.isArray(v)) return stringList(v).join(", ");
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (v == null) return "";
  return typeof v === "object" ? "" : String(v);
}

function ReviewDialog({ app, onClose }: { app: PartnerApplication; onClose: () => void }) {
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const { data: docs = [] } = useQuery({
    queryKey: ["admin-app-docs", app.id],
    queryFn: () => must<PartnerDocument[]>(db.from("partner_documents").select("*").eq("application_id", app.id)),
  });
  const { data: log = [] } = useQuery({
    queryKey: ["admin-app-log", app.id],
    queryFn: () => must<LogRow[]>(db.from("partner_application_log").select("*").eq("application_id", app.id).order("created_at", { ascending: false })),
  });
  const { data: owner } = useQuery({
    queryKey: ["admin-app-owner", app.user_id],
    queryFn: async () => (await must<Profile[]>(db.from("portal_profiles").select("*").eq("user_id", app.user_id)))[0] ?? null,
  });

  const review = useMutation({
    mutationFn: async (action: string) => {
      const { error } = await db.rpc("review_partner_application", { _id: app.id, _action: action, _note: note.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Saved.");
      setNote("");
      void qc.invalidateQueries({ queryKey: ["admin-applications"] });
      void qc.invalidateQueries({ queryKey: ["admin-app-log", app.id] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  async function openDoc(d: PartnerDocument) {
    const { data, error } = await db.storage.from("partner-files").createSignedUrl(d.storage_path, 300);
    if (error || !data) {
      toast.error(error?.message ?? "Could not open the file.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  const s: ApplicationStatus = app.status;
  const actions: { action: string; label: string; variant?: "default" | "outline" | "destructive"; needsNote?: boolean }[] = [];
  if (s === "submitted") actions.push({ action: "under_review", label: "Mark as in review", variant: "outline" });
  if (s === "submitted" || s === "under_review" || s === "changes_requested") {
    actions.push({ action: "approve", label: "Approve and list" });
    actions.push({ action: "request_changes", label: "Ask for changes", variant: "outline", needsNote: true });
    actions.push({ action: "decline", label: "Decline", variant: "destructive" });
  }
  if (s === "approved") {
    if (app.has_pending_changes) {
      actions.push({ action: "approve", label: "Publish their edits" });
      actions.push({ action: "keep_published", label: "Keep the current listing", variant: "outline" });
    }
    actions.push({ action: "suspend", label: "Pause listing", variant: "destructive" });
  }
  if (s === "suspended" || s === "declined") actions.push({ action: "reinstate", label: "Approve and list" });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{app.display_name ?? "Application"}</DialogTitle>
          <DialogDescription>
            {app.kind === "vendor" ? "Vendor" : "Co-host"} · {STATUS_COPY[app.status]?.label ?? app.status}
            {app.reference && ` · ${app.reference}`}
            {owner && ` · account: ${[owner.full_name, owner.email].filter(Boolean).join(", ")}`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 text-sm">
          {stepsFor(app.kind).map((step) => {
            const rows = visibleFields(step, app.data)
              .map((f) => [f.label, f.type === "services" ? serviceLines(app.data).map((l) => `${l.name}: ${l.price} ${l.unit}`).join("\n") : show(app.data[f.key])] as const)
              .filter(([, v]) => v);
            if (rows.length === 0) return null;
            return (
              <section key={step.title}>
                <h3 className="mb-1.5 font-medium">{step.title}</h3>
                <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[200px_1fr]">
                  {rows.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="whitespace-pre-wrap break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          })}

          <section>
            <h3 className="mb-1.5 font-medium">Documents</h3>
            {docs.length === 0 ? (
              <p className="text-muted-foreground">None uploaded.</p>
            ) : (
              <ul className="space-y-1">
                {docs.map((d) => (
                  <li key={d.id}>
                    <button type="button" className="flex items-center gap-2 underline" onClick={() => void openDoc(d)}>
                      <FileText className="h-4 w-4" /> {d.doc_type}: {d.file_name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2 rounded-lg border border-border p-3">
            <Textarea rows={2} value={note} aria-label="Note to the applicant" placeholder="Note to the applicant (required when asking for changes)" onChange={(e) => setNote(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {actions.map((a) => (
                <Button key={a.action + a.label} size="sm" variant={a.variant ?? "default"} disabled={review.isPending || (!!a.needsNote && !note.trim())} onClick={() => review.mutate(a.action)}>
                  {a.label}
                </Button>
              ))}
            </div>
            {app.admin_note && <p className="text-xs text-muted-foreground">Last note sent: {app.admin_note}</p>}
          </section>

          {log.length > 0 && (
            <section>
              <h3 className="mb-1.5 font-medium">History</h3>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {log.map((l) => (
                  <li key={l.id}>{format(parseISO(l.created_at), "MMM d, h:mm a")} · {l.action.replace(/_/g, " ")}{l.note && `: ${l.note}`}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
