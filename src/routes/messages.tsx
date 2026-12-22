import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { NoEventYet, RetreatPageHeader, useCurrentEvent } from "@/components/event-context";
import { MessageThread } from "@/components/message-thread";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/messages")({
  validateSearch: z.object({ draft: z.string().max(500).optional() }),
  head: () => ({
    meta: [
      { title: "Messages — Trembly Bald" },
      { name: "description", content: "Talk with the Trembly Bald team about your retreat." },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const { event, events, isLoading, select } = useCurrentEvent();
  const { draft } = Route.useSearch();
  if (isLoading) return null;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <RetreatPageHeader
        title="Messages"
        intro="One thread with the Trembly Bald team for this retreat. Questions, changes, quotes for extras: ask here and everything stays in one place."
        events={events}
        event={event}
        onSelect={select}
      />
      {!event ? (
        <NoEventYet />
      ) : (
        <Card>
          <CardContent className="p-4">
            <MessageThread
              key={event.id}
              eventId={event.id}
              prefill={draft}
              emptyText="No messages yet. Say hello or ask your first question."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
