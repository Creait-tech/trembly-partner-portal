// Vendor and co-host application: one question set per step, saved as you go, resumable.
// The same component is the partner's profile editor once they are approved.
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, FileText, Loader2, Plus, Trash2, Upload } from "lucide-react";
import {
  db,
  must,
  errorMessage,
  type ApplicationKind,
  type FormData,
  type Json,
  type PartnerApplication,
  type PartnerDocument,
} from "@/lib/db";
import { useAuth } from "@/lib/auth";
import {
  STATUS_COPY,
  isFilled,
  missingRequired,
  serviceLines,
  stepsFor,
  stringList,
  visibleFields,
  type FormField,
  type ServiceLine,
} from "@/lib/application-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const MAX_PHOTOS = 6;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function safeName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "-").slice(-80);
}

export function ApplicationWizard({ kind }: { kind: ApplicationKind }) {
  const { user, fullName, refresh: refreshAuth } = useAuth();
  const qc = useQueryClient();
  const steps = stepsFor(kind);
  const reviewIndex = steps.length; // the final "check and send" step
  const key = ["my-application", kind, user?.id];

  const { data: application, isLoading } = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const rows = await must<PartnerApplication[]>(
        db.from("partner_applications").select("*").eq("user_id", user!.id).eq("kind", kind),
      );
      return rows[0] ?? null;
    },
  });

  const [data, setData] = useState<FormData>({});
  const [step, setStep] = useState(0);
  const loaded = useRef(false);
  const dirty = useRef(false);

  useEffect(() => {
    if (isLoading || loaded.current) return;
    loaded.current = true;
    if (application) {
      setData(application.data ?? {});
      setStep(Math.min(Math.max(application.current_step - 1, 0), reviewIndex));
    } else {
      setData({ contact_name: fullName ?? "", email: user?.email ?? "" });
    }
  }, [isLoading, application, fullName, user, reviewIndex]);

  const save = useMutation({
    mutationFn: async (nextStep: number) => {
      const { data: row, error } = await db.rpc("save_partner_application", {
        _kind: kind,
        _data: data,
        _step: nextStep + 1,
      });
      if (error) throw new Error(error.message);
      return row as PartnerApplication;
    },
    onSuccess: (row) => {
      dirty.current = false;
      qc.setQueryData(key, row);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const submit = useMutation({
    mutationFn: async () => {
      await save.mutateAsync(reviewIndex);
      const { data: row, error } = await db.rpc("submit_partner_application", { _kind: kind });
      if (error) throw new Error(error.message);
      return row as PartnerApplication;
    },
    onSuccess: (row) => {
      qc.setQueryData(key, row);
      toast.success("Application sent.");
      void refreshAuth();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function set(fieldKey: string, value: Json) {
    dirty.current = true;
    setData((d) => ({ ...d, [fieldKey]: value }));
  }

  async function go(next: number) {
    if (dirty.current || !application) {
      try {
        await save.mutateAsync(next);
      } catch {
        return;
      }
    }
    setStep(next);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (isLoading || !user) return null;

  const status = application?.status ?? "draft";
  const copy = STATUS_COPY[status] ?? STATUS_COPY["draft"]!;
  const closed = status === "declined" || status === "suspended";
  const waiting = status === "submitted" || status === "under_review";
  const canSend = status === "draft" || status === "changes_requested";
  const missing = missingRequired(kind, data);
  const current = steps[step];

  return (
    <div className="space-y-5">
      <Card className={cn(status === "changes_requested" && "border-accent", status === "approved" && "border-primary")}>
        <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={status === "approved" ? "default" : "secondary"}>{copy.label}</Badge>
              {application?.reference && (
                <span className="text-xs text-muted-foreground">Reference {application.reference}</span>
              )}
              {application?.has_pending_changes && <Badge variant="outline">Edits waiting for review</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">{copy.body}</p>
            {application?.admin_note && (
              <p className="rounded-md bg-muted p-2 text-sm">
                <span className="font-medium">Note from the team:</span> {application.admin_note}
              </p>
            )}
          </div>
          {save.isPending && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Saving
            </span>
          )}
        </CardContent>
      </Card>

      {!closed && (
        <>
          <div className="space-y-2">
            <Progress value={((step + 1) / (steps.length + 1)) * 100} />
            <div className="flex flex-wrap gap-1.5">
              {[...steps.map((s) => s.title), "Check and send"].map((title, i) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => void go(i)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    i === step
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {i + 1}. {title}
                </button>
              ))}
            </div>
          </div>

          {current ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-xl">{current.title}</CardTitle>
                <CardDescription>{current.intro}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                {visibleFields(current, data).map((f) => (
                  <div key={f.key} className={cn("space-y-2", (f.wide || f.type === "textarea") && "sm:col-span-2")}>
                    <FieldInput
                      field={f}
                      data={data}
                      set={set}
                      userId={user.id}
                      applicationId={application?.id ?? null}
                      ensureSaved={async () => (application ?? (await save.mutateAsync(step))).id}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-xl">Check and send</CardTitle>
                <CardDescription>
                  {waiting
                    ? "Your application is with the team. You will hear from us by email."
                    : status === "approved"
                      ? "Your answers are saved. Changes to your public listing go live after the team reviews them."
                      : "Look over your answers. You can still edit after sending if the team asks for changes."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {steps.map((s, i) => (
                  <div key={s.title} className="rounded-lg border border-border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="font-medium">{s.title}</p>
                      <Button size="sm" variant="ghost" onClick={() => void go(i)}>Edit</Button>
                    </div>
                    <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[220px_1fr]">
                      {visibleFields(s, data).map((f) => (
                        <ReviewRow key={f.key} field={f} data={data} />
                      ))}
                    </dl>
                  </div>
                ))}
                {canSend && missing.length > 0 && (
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <p className="font-medium">Still needed before you can send:</p>
                    <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                      {missing.map((m) => <li key={m}>{m}</li>)}
                    </ul>
                  </div>
                )}
                {canSend && (
                  <Button onClick={() => submit.mutate()} disabled={submit.isPending || missing.length > 0}>
                    {submit.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {status === "changes_requested" ? "Send again" : "Send my application"}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={() => void go(step - 1)} disabled={step === 0 || save.isPending}>
              <ChevronLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            {step < reviewIndex ? (
              <Button onClick={() => void go(step + 1)} disabled={save.isPending}>
                Save and continue <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            ) : (
              <Button variant="outline" onClick={() => void save.mutateAsync(step).then(() => toast.success("Saved."))} disabled={save.isPending}>
                Save
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ReviewRow({ field, data }: { field: FormField; data: FormData }) {
  const v = data[field.key];
  let text: string;
  if (field.type === "services") {
    const lines = serviceLines(data);
    text = lines.length ? lines.map((l) => `${l.name}${l.price ? ` (${l.price}${l.unit ? ` ${l.unit}` : ""})` : ""}`).join(", ") : "";
  } else if (field.type === "photo") text = v ? "Added" : "";
  else if (field.type === "photos") text = stringList(v).length ? `${stringList(v).length} added` : "";
  else if (field.type === "documents") text = "See uploads on that step";
  else if (field.type === "checkbox") text = v === true ? "Yes" : "";
  else if (Array.isArray(v)) text = stringList(v).join(", ");
  else text = v == null ? "" : String(v);
  const missing = field.required && !isFilled(field, data);
  return (
    <>
      <dt className="text-muted-foreground">
        {field.label}
        {field.private && <span className="ml-1 text-[10px] uppercase tracking-wide">private</span>}
      </dt>
      <dd className={cn("min-w-0 break-words", missing && "text-destructive")}>
        {text || (missing ? "Needed" : "—")}
      </dd>
    </>
  );
}

function FieldInput({
  field,
  data,
  set,
  userId,
  applicationId,
  ensureSaved,
}: {
  field: FormField;
  data: FormData;
  set: (key: string, value: Json) => void;
  userId: string;
  applicationId: string | null;
  ensureSaved: () => Promise<string>;
}) {
  const id = `f-${field.key}`;
  const value = data[field.key];
  const label = (
    <Label htmlFor={id} className="flex flex-wrap items-center gap-1.5">
      {field.label}
      {field.required && <span className="text-destructive">*</span>}
      {field.private && <Badge variant="outline" className="text-[10px]">Private</Badge>}
    </Label>
  );
  const help = field.help && <p className="text-xs text-muted-foreground">{field.help}</p>;

  switch (field.type) {
    case "textarea":
      return (
        <>
          {label}
          <Textarea id={id} rows={3} value={String(value ?? "")} placeholder={field.placeholder} onChange={(e) => set(field.key, e.target.value)} />
          {help}
        </>
      );
    case "select":
      return (
        <>
          {label}
          <Select value={String(value ?? "")} onValueChange={(v) => set(field.key, v)}>
            <SelectTrigger id={id}><SelectValue placeholder="Choose one" /></SelectTrigger>
            <SelectContent>
              {(field.options ?? []).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
          {help}
        </>
      );
    case "multi": {
      const picked = stringList(value);
      return (
        <>
          {label}
          <div className="flex flex-wrap gap-2">
            {(field.options ?? []).map((o) => {
              const on = picked.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set(field.key, on ? picked.filter((p) => p !== o) : [...picked, o])}
                  className={cn(
                    "flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-colors",
                    on ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                  {o}
                </button>
              );
            })}
          </div>
          {help}
        </>
      );
    }
    case "checkbox":
      return (
        <div className="flex items-start gap-2.5">
          <Checkbox id={id} className="mt-0.5" checked={value === true} onCheckedChange={(v) => set(field.key, v === true)} />
          <Label htmlFor={id} className="font-normal leading-snug">
            {field.label}
            {field.required && <span className="ml-1 text-destructive">*</span>}
          </Label>
        </div>
      );
    case "services":
      return (
        <>
          {label}
          <ServicesEditor lines={serviceLines(data)} onChange={(lines) => set(field.key, lines as unknown as Json)} />
        </>
      );
    case "photo":
    case "photos":
      return (
        <>
          {label}
          <PhotoUploader
            userId={userId}
            urls={field.type === "photo" ? (value ? [String(value)] : []) : stringList(value)}
            max={field.type === "photo" ? 1 : MAX_PHOTOS}
            onChange={(urls) => set(field.key, field.type === "photo" ? (urls[0] ?? null) : urls)}
          />
        </>
      );
    case "documents":
      return (
        <>
          {label}
          <DocumentUploader userId={userId} applicationId={applicationId} ensureSaved={ensureSaved} />
        </>
      );
    default:
      return (
        <>
          {label}
          <Input
            id={id}
            type={field.type}
            value={value == null ? "" : String(value)}
            placeholder={field.placeholder}
            {...(field.type === "number" ? { min: 0 } : {})}
            onChange={(e) => set(field.key, e.target.value)}
          />
          {help}
        </>
      );
  }
}

function ServicesEditor({ lines, onChange }: { lines: ServiceLine[]; onChange: (l: ServiceLine[]) => void }) {
  const update = (i: number, patch: Partial<ServiceLine>) =>
    onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-3">
      {lines.map((l, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1fr_120px_140px_auto]">
          <Input value={l.name} placeholder="Service name" aria-label="Service name" onChange={(e) => update(i, { name: e.target.value })} />
          <Input value={l.price} placeholder="$ from" aria-label="Starting price" onChange={(e) => update(i, { price: e.target.value })} />
          <Input value={l.unit} placeholder="per person, per session..." aria-label="Price unit" onChange={(e) => update(i, { unit: e.target.value })} />
          <Button variant="ghost" size="icon" aria-label="Remove service" onClick={() => onChange(lines.filter((_, j) => j !== i))}>
            <Trash2 className="h-4 w-4" />
          </Button>
          <Input className="sm:col-span-4" value={l.description} placeholder="What is included" aria-label="What is included" onChange={(e) => update(i, { description: e.target.value })} />
        </div>
      ))}
      {lines.length < 20 && (
        <Button variant="outline" size="sm" onClick={() => onChange([...lines, { name: "", price: "", unit: "", description: "" }])}>
          <Plus className="mr-1 h-4 w-4" /> Add a service
        </Button>
      )}
    </div>
  );
}

function PhotoUploader({ userId, urls, max, onChange }: { userId: string; urls: string[]; max: number; onChange: (urls: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, max - urls.length)) {
        if (!IMAGE_TYPES.includes(file.type)) throw new Error("Photos must be JPG, PNG or WebP.");
        if (file.size > 8 * 1024 * 1024) throw new Error("Each photo must be under 8 MB.");
        const path = `${userId}/${Date.now()}-${safeName(file.name)}`;
        const { error } = await db.storage.from("partner-media").upload(path, file, { contentType: file.type });
        if (error) throw new Error(error.message);
        added.push(db.storage.from("partner-media").getPublicUrl(path).data.publicUrl);
      }
      onChange(max === 1 ? added.slice(0, 1) : [...urls, ...added]);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      {urls.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {urls.map((u) => (
            <div key={u} className="relative">
              <img src={u} alt="" className="h-24 w-24 rounded-lg border border-border object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => onChange(urls.filter((x) => x !== u))}
                className="absolute -right-2 -top-2 rounded-full border border-border bg-background p-1 shadow"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      {urls.length < max && (
        <>
          <input ref={input} type="file" accept={IMAGE_TYPES.join(",")} multiple={max > 1} className="hidden" onChange={(e) => void upload(e.target.files)} />
          <Button variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
            {max === 1 ? "Upload photo" : `Upload photos (${urls.length}/${max})`}
          </Button>
        </>
      )}
    </div>
  );
}

const DOC_TYPES = ["Certificate of insurance", "Business license", "Professional license", "Food service permit", "W-9", "Other"];

function DocumentUploader({ userId, applicationId, ensureSaved }: { userId: string; applicationId: string | null; ensureSaved: () => Promise<string> }) {
  const qc = useQueryClient();
  const [docType, setDocType] = useState(DOC_TYPES[0]!);
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const key = ["my-documents", applicationId];

  const { data: docs = [] } = useQuery({
    queryKey: key,
    enabled: !!applicationId,
    queryFn: () =>
      must<PartnerDocument[]>(
        db.from("partner_documents").select("*").eq("application_id", applicationId!).order("created_at"),
      ),
  });

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      if (!["application/pdf", ...IMAGE_TYPES].includes(file.type)) throw new Error("Upload a PDF or a photo.");
      if (file.size > 15 * 1024 * 1024) throw new Error("The file must be under 15 MB.");
      const appId = await ensureSaved();
      const path = `${userId}/docs/${Date.now()}-${safeName(file.name)}`;
      const { error } = await db.storage.from("partner-files").upload(path, file, { contentType: file.type });
      if (error) throw new Error(error.message);
      await must(
        db.from("partner_documents")
          .insert({ application_id: appId, doc_type: docType, file_name: file.name.slice(0, 200), storage_path: path, expires_on: expires || null })
          .select("id"),
      );
      setExpires("");
      void qc.invalidateQueries({ queryKey: ["my-documents"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(doc: PartnerDocument) {
    try {
      await db.storage.from("partner-files").remove([doc.storage_path]);
      await must(db.from("partner_documents").delete().eq("id", doc.id).select("id"));
      void qc.invalidateQueries({ queryKey: ["my-documents"] });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div className="space-y-3">
      {docs.length > 0 && (
        <ul className="divide-y divide-border/60 rounded-lg border border-border">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{d.doc_type}: {d.file_name}</span>
                {d.expires_on && <span className="shrink-0 text-xs text-muted-foreground">expires {d.expires_on}</span>}
              </span>
              <Button size="sm" variant="ghost" aria-label={`Remove ${d.file_name}`} onClick={() => void remove(d)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Document</Label>
          <Select value={docType} onValueChange={setDocType}>
            <SelectTrigger className="w-56" aria-label="Document type"><SelectValue /></SelectTrigger>
            <SelectContent>{DOC_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="doc-exp" className="text-xs">Expires (if it does)</Label>
          <Input id="doc-exp" type="date" className="w-44" value={expires} onChange={(e) => setExpires(e.target.value)} />
        </div>
        <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
          Choose file
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">PDF or photo, up to 15 MB. Only you and the Trembly Bald team can open these.</p>
    </div>
  );
}
