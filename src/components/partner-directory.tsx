// The Trembly Collective directory: approved vendors, or approved co-hosts.
// Shows only each partner's public profile. Contact details are exchanged when the
// partner accepts a request.
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, Heart, MapPin, Search, Send } from "lucide-react";
import { db, errorMessage, type ApplicationKind, type DirectoryEntry } from "@/lib/db";
import { serviceLines, stringList } from "@/lib/application-forms";
import { useMyEvents } from "@/components/event-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ALL = "all";
const NONE = "none";

function httpsUrl(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  const url = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function text(v: unknown): string {
  return typeof v === "string" || typeof v === "number" ? String(v) : "";
}

export function PartnerDirectory({ kind }: { kind: ApplicationKind }) {
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [open, setOpen] = useState<DirectoryEntry | null>(null);
  const [asking, setAsking] = useState<DirectoryEntry | null>(null);
  const key = ["partner-directory", kind];

  const { data: entries = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await db.rpc("partner_directory", { _kind: kind });
      if (error) throw new Error(error.message);
      return (data ?? []) as DirectoryEntry[];
    },
  });

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) {
      if (kind === "vendor") {
        if (e.primary_category) set.add(e.primary_category);
        e.categories.forEach((c) => set.add(c));
      } else stringList(e.published["retreat_themes"]).forEach((c) => set.add(c));
    }
    return [...set].sort();
  }, [entries, kind]);

  const shown = entries.filter((e) => {
    if (favoritesOnly && !e.is_favorite) return false;
    if (category !== ALL) {
      const cats = kind === "vendor" ? [e.primary_category, ...e.categories] : stringList(e.published["retreat_themes"]);
      if (!cats.includes(category)) return false;
    }
    if (query.trim()) {
      const hay = [e.display_name, e.summary, e.service_area, e.primary_category, ...e.categories, text(e.published["bio"])]
        .join(" ").toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  const favorite = useMutation({
    mutationFn: async (e: DirectoryEntry) => {
      const q = e.is_favorite
        ? db.from("partner_favorites").delete().eq("application_id", e.id)
        : db.from("partner_favorites").insert({ application_id: e.id });
      const { error } = await q;
      if (error) throw new Error(error.message);
    },
    onMutate: (e) => {
      qc.setQueryData<DirectoryEntry[]>(key, (old) =>
        (old ?? []).map((x) => (x.id === e.id ? { ...x, is_favorite: !x.is_favorite } : x)),
      );
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      void qc.invalidateQueries({ queryKey: key });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" value={query} placeholder="Search by name, service or town" aria-label="Search" onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-56" aria-label="Filter"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{kind === "vendor" ? "All categories" : "All themes"}</SelectItem>
            {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant={favoritesOnly ? "default" : "outline"} onClick={() => setFavoritesOnly((v) => !v)}>
          <Heart className={cn("mr-2 h-4 w-4", favoritesOnly && "fill-current")} /> Saved
        </Button>
      </div>

      {isLoading ? null : shown.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-14 text-center text-sm text-muted-foreground">
            {entries.length === 0
              ? kind === "vendor"
                ? "No vendors are listed yet. The team is reviewing the first applications."
                : "No co-hosts are listed yet. Be the first: add your co-host profile from the menu."
              : "Nothing matches. Try a different search or filter."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((e) => {
            const photo = httpsUrl(e.published["photo_url"]);
            const first = serviceLines(e.published)[0];
            return (
              <Card key={e.id} className="flex flex-col overflow-hidden">
                <button type="button" className="text-left" onClick={() => setOpen(e)} aria-label={`Open ${e.display_name ?? "profile"}`}>
                  {photo ? (
                    <img src={photo} alt="" className="h-40 w-full object-cover" />
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-muted font-display text-4xl text-muted-foreground">
                      {(e.display_name ?? "?").slice(0, 1)}
                    </div>
                  )}
                </button>
                <CardContent className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-lg leading-tight">{e.display_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {kind === "vendor" ? e.primary_category : stringList(e.published["retreat_themes"]).slice(0, 2).join(" · ")}
                      </p>
                    </div>
                    <button type="button" aria-label={e.is_favorite ? "Remove from saved" : "Save"} aria-pressed={e.is_favorite} onClick={() => favorite.mutate(e)}>
                      <Heart className={cn("h-5 w-5", e.is_favorite ? "fill-accent text-accent" : "text-muted-foreground")} />
                    </button>
                  </div>
                  {e.summary && <p className="line-clamp-3 text-sm text-muted-foreground">{e.summary}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-xs text-muted-foreground">
                    {(e.service_area || text(e.published["location"])) && (
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{e.service_area || text(e.published["location"])}</span>
                    )}
                    {first?.price && <Badge variant="outline">From {first.price}{first.unit ? ` ${first.unit}` : ""}</Badge>}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => setOpen(e)}>View</Button>
                    <Button size="sm" className="flex-1" onClick={() => setAsking(e)}>
                      <Send className="mr-1 h-3.5 w-3.5" /> {kind === "vendor" ? "Ask" : "Connect"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {open && <ProfileDialog entry={open} kind={kind} onClose={() => setOpen(null)} onAsk={() => { setAsking(open); setOpen(null); }} />}
      {asking && <RequestDialog entry={asking} kind={kind} onClose={() => setAsking(null)} />}
    </div>
  );
}

function ProfileDialog({ entry, kind, onClose, onAsk }: { entry: DirectoryEntry; kind: ApplicationKind; onClose: () => void; onAsk: () => void }) {
  const p = entry.published;
  const [guests, setGuests] = useState("");
  const services = serviceLines(p);
  const website = httpsUrl(p["website"]);
  const portfolio = stringList(p["portfolio"]).map(httpsUrl).filter((u): u is string => !!u);
  const count = Math.max(0, Number(guests) || 0);
  const facts: [string, string][] = (
    [
      ["Based in", entry.service_area || text(p["location"])],
      ["Travels", text(p["travel_radius_miles"]) && `${text(p["travel_radius_miles"])} miles`],
      ["Travel fee", text(p["travel_fee"])],
      ["Notice needed", text(p["notice_days"]) && `${text(p["notice_days"])} days`],
      ["Group size", [text(p["group_size_min"]), text(p["group_size_max"])].filter(Boolean).join(" to ") || text(p["group_size_range"])],
      ["Experience", text(p["years_in_business"] ?? p["retreat_experience_years"]) && `${text(p["years_in_business"] ?? p["retreat_experience_years"])} years`],
      ["Diets", stringList(p["diets"]).join(", ")],
      ["Open to", stringList(p["collaboration_preferences"]).join(", ")],
      ["Languages", text(p["languages"])],
      ["Instagram", text(p["instagram"])],
    ] as [string, string][]
  ).filter(([, v]) => v);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{entry.display_name}</DialogTitle>
          <DialogDescription>
            {kind === "vendor"
              ? [entry.primary_category, ...entry.categories.filter((c) => c !== entry.primary_category)].filter(Boolean).join(" · ")
              : stringList(p["retreat_themes"]).join(" · ")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 text-sm">
          {entry.summary && <p className="text-base">{entry.summary}</p>}
          {(["bio", "history", "mission", "specialties"] as const).map((k) =>
            text(p[k]) ? <p key={k} className="whitespace-pre-wrap text-muted-foreground">{text(p[k])}</p> : null,
          )}

          {services.length > 0 && (
            <div className="space-y-2">
              <p className="font-medium">Services</p>
              <ul className="divide-y divide-border/60 rounded-lg border border-border">
                {services.map((s, i) => (
                  <li key={i} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-medium">{s.name}</p>
                      {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
                    </div>
                    {s.price && <span className="shrink-0 tabular-nums">{s.price} {s.unit}</span>}
                  </li>
                ))}
              </ul>
              {services.some((s) => /person|guest/i.test(s.unit)) && (
                <div className="rounded-lg bg-muted/60 p-3">
                  <Label htmlFor="est-guests" className="text-xs">Quick estimate: how many guests?</Label>
                  <Input id="est-guests" type="number" min={0} className="mt-1 w-32" value={guests} onChange={(e) => setGuests(e.target.value)} />
                  {count > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {services.filter((s) => /person|guest/i.test(s.unit)).map((s, i) => {
                        const unit = Number(s.price.replace(/[^0-9.]/g, ""));
                        return unit > 0 ? (
                          <li key={i}>{s.name}: about ${(unit * count).toLocaleString("en-US")} for {count} guests</li>
                        ) : null;
                      })}
                      <li>A rough guide only. The partner confirms the real price.</li>
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {(["rate_notes", "meal_pricing", "menus", "staffing", "availability", "equipment_notes"] as const).map((k) =>
            text(p[k]) ? (
              <div key={k}>
                <p className="font-medium">
                  {{ rate_notes: "Pricing notes", meal_pricing: "Meal pricing", menus: "Sample menus", staffing: "Staffing and service", availability: "Availability", equipment_notes: "Equipment" }[k]}
                </p>
                <p className="whitespace-pre-wrap text-muted-foreground">{text(p[k])}</p>
              </div>
            ) : null,
          )}

          {facts.length > 0 && (
            <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[140px_1fr]">
              {facts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}

          {portfolio.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {portfolio.map((u) => <img key={u} src={u} alt="" className="aspect-square w-full rounded-lg object-cover" />)}
            </div>
          )}

          <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
            Email and phone are shared once {entry.display_name ?? "this partner"} accepts your request.
          </p>
        </div>
        <DialogFooter className="gap-2">
          {website && (
            <Button asChild variant="outline">
              <a href={website} target="_blank" rel="noopener noreferrer">Website <ExternalLink className="ml-1 h-3 w-3" /></a>
            </Button>
          )}
          <Button onClick={onAsk}><Send className="mr-1 h-4 w-4" /> {kind === "vendor" ? "Send an inquiry" : "Ask to work together"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RequestDialog({ entry, kind, onClose }: { entry: DirectoryEntry; kind: ApplicationKind; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: events = [] } = useMyEvents();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [eventId, setEventId] = useState(NONE);
  const [guests, setGuests] = useState("");
  const [dates, setDates] = useState("");

  const send = useMutation({
    mutationFn: async () => {
      const { error } = await db.rpc("send_partner_request", {
        _application_id: entry.id,
        _kind: kind === "vendor" ? "inquiry" : "collab",
        _subject: subject.trim(),
        _message: message.trim(),
        _details: { guests: guests.trim(), dates: dates.trim() },
        _event_id: eventId === NONE ? null : eventId,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(`Sent to ${entry.display_name ?? "the partner"}. Track it under Requests.`);
      void qc.invalidateQueries({ queryKey: ["partner-requests"] });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{kind === "vendor" ? "Inquiry for" : "Request to"} {entry.display_name}</DialogTitle>
          <DialogDescription>
            They get a notice and can accept or decline. If they accept, you can message each other and see contact details.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {events.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="rq-event">Which retreat?</Label>
              <Select value={eventId} onValueChange={setEventId}>
                <SelectTrigger id="rq-event"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Not for a specific retreat</SelectItem>
                  {events.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="rq-subject">Subject</Label>
            <Input id="rq-subject" value={subject} maxLength={200} placeholder={kind === "vendor" ? "Catering for a 3-night retreat" : "Co-leading a spring retreat"} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rq-dates">Dates</Label>
              <Input id="rq-dates" value={dates} placeholder="April 9 to 12, 2027" onChange={(e) => setDates(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rq-guests">Group size</Label>
              <Input id="rq-guests" value={guests} placeholder="About 20" onChange={(e) => setGuests(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rq-message">Message</Label>
            <Textarea id="rq-message" rows={4} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => send.mutate()} disabled={send.isPending || !subject.trim() || !message.trim()}>Send</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
