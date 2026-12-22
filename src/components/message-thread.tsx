// A simple conversation: either a retreat's thread with the Trembly Bald team, or the
// thread that opens between two partners once a request is accepted.
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { db, must, errorMessage, type Message } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function MessageThread({
  eventId,
  requestId,
  emptyText,
  prefill,
}: {
  eventId?: string | undefined;
  requestId?: string | undefined;
  emptyText: string;
  prefill?: string | undefined;
}) {
  const { user, fullName } = useAuth();
  const qc = useQueryClient();
  const [body, setBody] = useState(prefill ?? "");
  const bottom = useRef<HTMLDivElement>(null);
  const column = eventId ? "event_id" : "request_id";
  const id = eventId ?? requestId ?? "";
  const key = ["messages", column, id];

  useEffect(() => {
    if (prefill) setBody(prefill);
  }, [prefill]);

  const { data: messages = [] } = useQuery({
    queryKey: key,
    enabled: !!id,
    queryFn: () =>
      must<Message[]>(db.from("portal_messages").select("*").eq(column, id).order("created_at")),
    refetchInterval: 20_000,
  });

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  const send = useMutation({
    mutationFn: async () => {
      await must(
        db
          .from("portal_messages")
          .insert({ [column]: id, body: body.trim(), sender_name: fullName })
          .select("id"),
      );
    },
    onSuccess: () => {
      setBody("");
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-lg border border-border bg-muted/20 p-3">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          messages.map((m) => {
            const mine = m.sender === user?.id;
            return (
              <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                    mine ? "bg-primary text-primary-foreground" : "bg-card border border-border",
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={cn("mt-1 text-[11px]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
                    {mine ? "You" : (m.sender_name ?? "Trembly Bald")} · {format(parseISO(m.created_at), "MMM d, h:mm a")}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>
      <div className="flex items-end gap-2">
        <Textarea
          rows={2}
          value={body}
          maxLength={4000}
          aria-label="Write a message"
          placeholder="Write a message..."
          onChange={(e) => setBody(e.target.value)}
        />
        <Button onClick={() => send.mutate()} disabled={send.isPending || !body.trim()} aria-label="Send">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
