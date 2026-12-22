import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Mail, Phone } from "lucide-react";
import { db, must, errorMessage, type PartnerRequest } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { MessageThread } from "@/components/message-thread";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/requests")({
  head: () => ({
    meta: [
      { title: "Requests — Trembly Bald" },
      { name: "description", content: "Inquiries and requests between hosts, vendors and co-hosts." },
    ],
  }),
  component: RequestsPage,
});

const STATUS: Record<PartnerRequest["status"], { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Waiting for a reply", variant: "secondary" },
  accepted: { label: "Accepted", variant: "default" },
  declined: { label: "Declined", variant: "outline" },
  withdrawn: { label: "Withdrawn", variant: "outline" },
};

function RequestsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["partner-requests", user?.id];
  const { data: requests = [], isLoading } = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: () => must<PartnerRequest[]>(db.from("partner_requests").select("*").order("created_at", { ascending: false })),
    refetchInterval: 60_000,
  });

  const act = useMutation({
    mutationFn: async (a: { fn: "respond_partner_request" | "withdraw_partner_request"; args: Record<string, unknown> }) => {
      const { error } = await db.rpc(a.fn, a.args);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading || !user) return null;
  const received = requests.filter((r) => r.to_user === user.id);
  const sent = requests.filter((r) => r.from_user === user.id);
  const other = requests.filter((r) => r.to_user !== user.id && r.from_user !== user.id);
  const pending = received.filter((r) => r.status === "pending").length;

  const list = (items: PartnerRequest[], mode: "received" | "sent" | "all", empty: string) =>
    items.length === 0 ? (
      <Card className="border-dashed"><CardContent className="py-12 text-center text-sm text-muted-foreground">{empty}</CardContent></Card>
    ) : (
      <div className="space-y-4">
        {items.map((r) => (
          <RequestCard
            key={r.id}
            request={r}
            mode={mode}
            busy={act.isPending}
            onRespond={(accept) => act.mutate({ fn: "respond_partner_request", args: { _id: r.id, _accept: accept } })}
            onWithdraw={() => act.mutate({ fn: "withdraw_partner_request", args: { _id: r.id } })}
          />
        ))}
      </div>
    );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground">Requests</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Inquiries and requests to work together. Once one is accepted, you can message each other here and see contact details.
        </p>
      </div>
      <Tabs defaultValue={received.length || !sent.length ? "received" : "sent"}>
        <TabsList>
          <TabsTrigger value="received">Received{pending > 0 ? ` (${pending} new)` : ""}</TabsTrigger>
          <TabsTrigger value="sent">Sent</TabsTrigger>
          {other.length > 0 && <TabsTrigger value="all">All partners</TabsTrigger>}
        </TabsList>
        <TabsContent value="received" className="pt-3">
          {list(received, "received", "Nothing yet. Requests from hosts show up here once your profile is approved.")}
        </TabsContent>
        <TabsContent value="sent" className="pt-3">
          {list(sent, "sent", "You have not sent any requests. Browse Find Vendors or the Co-host Network to start one.")}
        </TabsContent>
        {other.length > 0 && <TabsContent value="all" className="pt-3">{list(other, "all", "")}</TabsContent>}
      </Tabs>
    </div>
  );
}

function RequestCard({
  request: r,
  mode,
  busy,
  onRespond,
  onWithdraw,
}: {
  request: PartnerRequest;
  mode: "received" | "sent" | "all";
  busy: boolean;
  onRespond: (accept: boolean) => void;
  onWithdraw: () => void;
}) {
  const [showThread, setShowThread] = useState(false);
  const status = STATUS[r.status];
  const contact = mode === "received" ? r.shared_contact?.requester : r.shared_contact?.partner;
  const details = [r.details?.["dates"], r.details?.["guests"] ? `${String(r.details["guests"])} guests` : ""].filter(Boolean).join(" · ");

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="font-display text-lg">{r.subject}</CardTitle>
            <CardDescription>
              {mode === "received" ? `From ${r.from_name ?? "a host"}` : mode === "sent" ? `To ${r.to_name ?? "a partner"}` : `${r.from_name ?? "Host"} to ${r.to_name ?? "partner"}`}
              {" · "}{format(parseISO(r.created_at), "MMM d, yyyy")}
              {details && ` · ${details}`}
            </CardDescription>
          </div>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="whitespace-pre-wrap">{r.message}</p>
        {r.status === "pending" && mode === "received" && (
          <div className="flex gap-2">
            <Button disabled={busy} onClick={() => onRespond(true)}>Accept</Button>
            <Button variant="outline" disabled={busy} onClick={() => onRespond(false)}>Decline</Button>
          </div>
        )}
        {r.status === "pending" && mode === "sent" && (
          <Button variant="outline" size="sm" disabled={busy} onClick={onWithdraw}>Withdraw request</Button>
        )}
        {r.status === "accepted" && (
          <>
            {contact && (contact.email || contact.phone) && (
              <div className="flex flex-wrap gap-3 rounded-lg bg-muted/60 p-3">
                <span className="font-medium">{contact.name}</span>
                {contact.email && <a className="flex items-center gap-1 underline" href={`mailto:${contact.email}`}><Mail className="h-3.5 w-3.5" />{contact.email}</a>}
                {contact.phone && <a className="flex items-center gap-1 underline" href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}><Phone className="h-3.5 w-3.5" />{contact.phone}</a>}
              </div>
            )}
            {mode !== "all" && (
              showThread ? (
                <MessageThread requestId={r.id} emptyText="No messages yet. Say hello." />
              ) : (
                <Button variant="outline" size="sm" onClick={() => setShowThread(true)}>Open messages</Button>
              )
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
