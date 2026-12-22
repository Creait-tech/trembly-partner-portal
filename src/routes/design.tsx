import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Circle } from "lucide-react";
import { db, must, errorMessage } from "@/lib/db";
import { HOST_BRIEF, HOST_BRIEF_COUNT } from "@/lib/host-brief";
import { NoEventYet, RetreatPageHeader, useCurrentEvent } from "@/components/event-context";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/design")({
  head: () => ({
    meta: [
      { title: "Retreat Design — Trembly Bald" },
      { name: "description", content: "Your retreat design brief: 38 short questions that shape the plan." },
    ],
  }),
  component: DesignPage,
});

interface AnswerRow {
  question_key: string;
  answer: string | null;
}

function DesignPage() {
  const { event, events, isLoading, select } = useCurrentEvent();
  const qc = useQueryClient();
  const key = ["event-answers", event?.id];
  const { data: rows } = useQuery({
    queryKey: key,
    enabled: !!event,
    queryFn: () =>
      must<AnswerRow[]>(db.from("event_answers").select("question_key, answer").eq("event_id", event!.id)),
  });

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!event || !rows || loadedFor.current === event.id) return;
    loadedFor.current = event.id;
    setAnswers(Object.fromEntries(rows.map((r) => [r.question_key, r.answer ?? ""])));
  }, [event, rows]);

  async function saveAnswer(id: string, value: string) {
    if (!event) return;
    const saved = rows?.find((r) => r.question_key === id)?.answer ?? "";
    if (value.trim() === saved.trim()) return;
    try {
      await must(
        db
          .from("event_answers")
          .upsert({ event_id: event.id, question_key: id, answer: value.trim() || null, updated_at: new Date().toISOString() })
          .select("question_key"),
      );
      void qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const answered = HOST_BRIEF.flatMap((s) => s.questions).filter((q) => (answers[q.id] ?? "").trim()).length;

  if (isLoading) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <RetreatPageHeader
        title="Retreat Design"
        intro="Your design brief. Short answers are fine, and you can come back any time. Each answer saves when you leave the box, and the Trembly Bald team reads them to plan with you."
        events={events}
        event={event}
        onSelect={select}
      />
      {!event ? (
        <NoEventYet />
      ) : (
        <>
          <Card>
            <CardContent className="space-y-2 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">
                  {answered} of {HOST_BRIEF_COUNT} answered
                </span>
                <span className="text-muted-foreground">{Math.round((answered / HOST_BRIEF_COUNT) * 100)}%</span>
              </div>
              <Progress value={(answered / HOST_BRIEF_COUNT) * 100} />
            </CardContent>
          </Card>

          <Accordion type="multiple" defaultValue={[HOST_BRIEF[0]?.title ?? ""]} className="space-y-3">
            {HOST_BRIEF.map((section) => {
              const done = section.questions.filter((q) => (answers[q.id] ?? "").trim()).length;
              return (
                <AccordionItem key={section.title} value={section.title} className="rounded-lg border border-border bg-card px-4">
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex items-center gap-3 text-left">
                      {done === section.questions.length ? (
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                      ) : (
                        <Circle className="h-5 w-5 text-muted-foreground" />
                      )}
                      <span className="font-display text-lg">{section.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {done}/{section.questions.length}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-5 pb-5">
                    {section.questions.map((q) => (
                      <div key={q.id} className="space-y-1.5">
                        <label htmlFor={q.id} className="block text-sm font-medium">
                          {q.prompt}
                        </label>
                        {q.guidance && <p className="text-xs text-muted-foreground">{q.guidance}</p>}
                        <Textarea
                          id={q.id}
                          rows={2}
                          value={answers[q.id] ?? ""}
                          onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                          onBlur={(e) => void saveAnswer(q.id, e.target.value)}
                        />
                      </div>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </>
      )}
    </div>
  );
}
