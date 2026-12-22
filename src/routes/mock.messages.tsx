import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MessageSquare, Send } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMock } from "@/lib/mock/mock-context";
import {
  CATERERS,
  EXPERIENCES,
  catererThread,
  guestThread,
  threadById,
  type MessageThread,
} from "@/lib/mock/catalogs";

export const Route = createFileRoute("/mock/messages")({
  head: () => ({
    meta: [
      { title: "Message Center — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Sample message center for The Reset Retreat, a fictional preview.",
      },
      { property: "og:title", content: "Message Center — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample message center for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockMessagesPage,
});

function MockMessagesPage() {
  return (
    <HostChrome>
      <MessagesContent />
    </HostChrome>
  );
}

function MessagesContent() {
  const { state, sendMessage, composeTarget, setComposeTarget } = useMock();

  // Selected caterer gets its own demo thread.
  const caterer = state.preferredCatererId
    ? (CATERERS.find((c) => c.id === state.preferredCatererId) ?? null)
    : null;

  // Instructor threads appear only when the corresponding experience is selected. Multiple
  // experiences may share a thread (e.g. sound healing & breathwork), so dedupe by thread id.
  const instructorThreads: MessageThread[] = [];
  const seen = new Set<string>();
  for (const expId of state.selectedExperiences) {
    const exp = EXPERIENCES.find((e) => e.id === expId);
    if (exp?.threadId) {
      const t = threadById(exp.threadId);
      if (t && !seen.has(t.id)) {
        seen.add(t.id);
        instructorThreads.push(t);
      }
    }
  }

  const teamThreads: MessageThread[] = [
    threadById("thread-trembly")!,
    ...(caterer ? [catererThread(caterer)] : []),
    ...instructorThreads,
  ];

  // Each guest in the roster (including guests added in the demo) gets a distinct thread keyed by
  // their stable guest id. Messages persist per thread in the shared mock session.
  const guestThreads: MessageThread[] = state.guests.map((g) => guestThread(g));

  const threads: MessageThread[] = [...teamThreads, ...guestThreads];

  // Opens on the selected caterer's thread by default; derived at render so a restored quote
  // (applied after mount) is always reflected.
  const [activeId, setActiveId] = useState<string | null>(null);
  const defaultId = caterer ? caterer.threadId : "thread-trembly";
  const [draft, setDraft] = useState("");

  // Consume a compose target (deep link from Build My Retreat or Resources): open the matching
  // thread and prefill the composer, then clear the one-shot target.
  useEffect(() => {
    if (!composeTarget) return;
    if (threads.some((t) => t.id === composeTarget.threadId)) {
      setActiveId(composeTarget.threadId);
    }
    setDraft(composeTarget.prefill);
    setComposeTarget(null);
    // threads is derived from state and recomputed each render; intentionally not a dep here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeTarget]);

  const thread = threads.find((t) => t.id === (activeId ?? defaultId)) ?? threads[0]!;
  const hostMessages = state.messages[thread.id] ?? [];

  function handleSend() {
    const text = draft.trim();
    if (!text) return;
    sendMessage(thread.id, text);
    setDraft("");
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl">Message Center</h1>
        <p className="text-sm text-muted-foreground">
          Message your Trembly team, caterer, instructors, and guests in one place. Messages here
          are demo-only and stay in this preview — nothing is sent to a real person.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        {/* Thread list */}
        <nav
          aria-label="Message threads"
          className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto pr-1"
        >
          <ThreadSection label="Team & vendors">
            {teamThreads.map((t) => (
              <ThreadButton
                key={t.id}
                thread={t}
                active={thread.id === t.id}
                onClick={() => setActiveId(t.id)}
              />
            ))}
          </ThreadSection>
          {guestThreads.length > 0 && (
            <ThreadSection label={`Guests (${guestThreads.length})`}>
              {guestThreads.map((t) => (
                <ThreadButton
                  key={t.id}
                  thread={t}
                  active={thread.id === t.id}
                  onClick={() => setActiveId(t.id)}
                />
              ))}
            </ThreadSection>
          )}
        </nav>

        {/* Active thread */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">{thread.label}</CardTitle>
            <CardDescription>{thread.who}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3">
            <div className="flex-1 space-y-3 overflow-y-auto rounded-lg border border-border p-4">
              {renderMessages(thread, hostMessages)}
            </div>
            <div className="flex items-center gap-2">
              <Input
                aria-label="Type a message"
                placeholder="Type a demo message…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSend();
                }}
              />
              <Button size="sm" onClick={handleSend} disabled={!draft.trim()}>
                <Send className="mr-1 h-3.5 w-3.5" />
                Send
              </Button>
            </div>
            <SampleNote>Demo-only — no real messages are sent.</SampleNote>
          </CardContent>
        </Card>
      </div>

      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base">Need help next?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 text-sm">
          <Button asChild size="sm" variant="outline">
            <Link to="/mock/design">
              Open Build and Design My Retreat
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/mock/guests">
              Guests &amp; Rooming
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/mock/budget">
              Budget &amp; Pricing
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function ThreadSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}

function ThreadButton({
  thread,
  active,
  onClick,
}: {
  thread: MessageThread;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left transition-colors ${
        active ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
      }`}
    >
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 shrink-0 text-primary" />
        <span className="font-medium text-sm">{thread.label}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{thread.who}</p>
    </button>
  );
}

function renderMessages(thread: MessageThread, hostMessages: string[]) {
  const all: { from: "them" | "me"; text: string }[] = [...thread.seed];
  for (const text of hostMessages) {
    all.push({ from: "me", text });
  }
  return all.map((msg, i) => (
    <div key={i} className={`flex ${msg.from === "me" ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
          msg.from === "me" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
        }`}
      >
        {msg.text}
      </div>
    </div>
  ));
}
