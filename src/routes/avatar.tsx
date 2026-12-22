import { useState, useMemo, useCallback, useTransition } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "sonner";
import { ChevronLeft, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const NO_SEARCH = {} as never;
const NO_PARAMS = {} as never;

export const Route = createFileRoute("/avatar")({
  head: () => ({
    meta: [
      { title: "Know Your Ideal Guest — Trembly Bald" },
      {
        name: "description",
        content:
          "A 62-question guided avatar development questionnaire for ticketed retreat hosts.",
      },
      { property: "og:title", content: "Know Your Ideal Guest — Trembly Bald" },
      {
        property: "og:description",
        content:
          "A 62-question guided avatar development questionnaire for ticketed retreat hosts.",
      },
    ],
  }),
  component: AvatarPage,
});

interface Question {
  id: string;
  prompt: string;
  guidance: string;
  example?: string | undefined;
}

interface Exercise {
  number: string;
  title: string;
  questions: Question[];
}

// Source of truth: Retreat Coordinator Workbook, "04 Avatar" sheet (AV-01..AV-62).
function exercise(
  number: string,
  title: string,
  rows: [string, string, string, string?][],
): Exercise {
  return {
    number,
    title,
    questions: rows.map(([id, prompt, guidance, example]) => ({
      id,
      prompt,
      guidance,
      ...(example ? { example } : {}),
    })),
  };
}

const EXERCISES: Exercise[] = [
  exercise("0", "Avatar Focus", [
    [
      "AV-01",
      "How many distinct buying motivations do you need to understand for this retreat?",
      "Start with one; add only if guests have meaningfully different reasons to book.",
      "One core audience with two purchasing motivations",
    ],
    [
      "AV-02",
      "What is the specific retreat offer and who is it NOT for?",
      "Different events can attract different versions of the same audience.",
      "Rest-focused vs adventure-focused experience",
    ],
    [
      "AV-03",
      "Give this avatar a memorable working name and buying-motivation label.",
      "Avoid reducing them to age or job.",
      "Nia — The Accomplished Caretaker",
    ],
    [
      "AV-04",
      "What evidence suggests this audience wants this event?",
      "List interviews, DMs, past clients, inquiries, registrations; don't count intuition as proof.",
      "Three prospects requested quiet time, not more workshops",
    ],
  ]),
  exercise("1", "Real-Life Context", [
    [
      "AV-05",
      "Describe a typical weekday in their own words.",
      "What happens from waking up to bedtime, and who/what claims their attention?",
      "School drop-off, early calls, late dinner",
    ],
    [
      "AV-06",
      "Describe an ordinary weekend.",
      "Where do they go, what do they do for enjoyment, and what gets postponed?",
      "Saturday errands then brunch; saved hikes never booked",
    ],
    [
      "AV-07",
      "What roles do they carry and which feel most defining?",
      "Employee, parent, partner, caretaker, creator, community member—only if relevant.",
      "“The one who organizes everything”",
    ],
    [
      "AV-08",
      "Which aspects of their life are genuinely going well?",
      "Don't invent a crisis to make your offer appealing.",
      "Loves career, friends and independence",
    ],
    [
      "AV-09",
      "What time, travel, financial or caregiving constraints affect attending?",
      "Describe real booking logistics, not just assumed income.",
      "Needs to arrange childcare before spending on a trip",
    ],
    [
      "AV-10",
      "Which age, location, career or household factors materially affect the offer?",
      "Skip unsupported demographic profiling; distinguish known from hypothesized.",
      "Lives within driving distance; has vacation days",
    ],
  ]),
  exercise("2", "Identity Psychology", [
    [
      "AV-11",
      "What do they believe about who they are?",
      "Complete: “I am the kind of person who…”",
      "“I always figure things out”",
    ],
    [
      "AV-12",
      "What role or identity have they outgrown but still perform?",
      "What would changing it mean socially or personally?",
      "Always being the responsible friend",
    ],
    [
      "AV-13",
      "What are they proud of?",
      "What have they worked hard to build and don't want dismissed?",
      "Career growth, reliable relationships",
    ],
    [
      "AV-14",
      "What private desire feels difficult to admit?",
      "What do they want even if nothing is obviously wrong?",
      "A weekend where nobody asks them to plan",
    ],
    [
      "AV-15",
      "What internal contradiction do they live with?",
      "Contrast public identity and private wish, without diagnosis.",
      "Confident professionally, hesitant to try art",
    ],
    [
      "AV-16",
      "What beliefs influence whether they can prioritize themselves?",
      "Use their words rather than assigning trauma or a disorder.",
      "“I should save that money for something practical”",
    ],
    [
      "AV-17",
      "What would a more satisfying version of their life include?",
      "Describe a concrete ordinary-life change, not a guaranteed transformation.",
      "Trying one new hobby monthly",
    ],
  ]),
  exercise("3", "Pain Points / Real Frictions", [
    [
      "AV-18",
      "What are their top three frustrations right now?",
      "Each must have an observable example.",
      "Exhausted by planning all vacations",
    ],
    [
      "AV-19",
      "What triggers each frustration during the week?",
      "Who says what, where, and what time?",
      "The third “what's for dinner?” text on Wednesday",
    ],
    [
      "AV-20",
      "What do they tell themselves immediately after the frustrating moment?",
      "Use a plausible phrase and mark as a hypothesis until heard.",
      "“Why am I irritated when I have so much?”",
    ],
    [
      "AV-21",
      "What small actions show the problem persists?",
      "What do they repeatedly do, postpone, avoid or overdo?",
      "Saves group trip ideas but never books",
    ],
    [
      "AV-22",
      "How does this affect time, relationships, energy or leisure?",
      "Avoid unsupported medical or mental-health claims.",
      "Misses social plans because organizing feels like work",
    ],
    [
      "AV-23",
      "What have they already tried and what was missing?",
      "Vacations, workshops, books, gym, coaching, solo rest, other retreats.",
      "Spa day felt good, but she wanted connection",
    ],
    [
      "AV-24",
      "What concern would they reject in marketing as exaggerated or irrelevant?",
      "What does NOT describe them?",
      "She isn't unconfident or in crisis",
    ],
  ]),
  exercise("4", "Micro-Moments", [
    [
      "AV-25",
      "Write a Monday-morning micro-scene: when, where, what happens?",
      "Include clock time, setting, action, thought and feeling.",
      "7:12 AM checking three people's needs before work",
    ],
    [
      "AV-26",
      "Write a midweek micro-scene that reveals tension.",
      "Show what makes the problem feel real in daily life.",
      "Wednesday 6:45 PM, dinner request after a long day",
    ],
    [
      "AV-27",
      "Write an evening or weekend micro-scene.",
      "What do they save, search, say no to or fantasize about?",
      "Sunday 9 PM opening a planner full of obligations",
    ],
    [
      "AV-28",
      "Write one joyful micro-scene that shows what they love.",
      "We also sell desire, pleasure and possibility.",
      "Laughs through a spontaneous pottery class",
    ],
    [
      "AV-29",
      "What is the “I'm done doing this” moment?",
      "Describe an ordinary or defining event that shifts tolerance.",
      "Comes home from a trip more tired than before",
    ],
    [
      "AV-30",
      "What glimpse of possibility makes them think “I want that”?",
      "What retreat footage or story would spark desire?",
      "Sees strangers laughing at an art workshop",
    ],
    [
      "AV-31",
      "What changed between awareness and willingness to act?",
      "Identify the decision trigger, not only dissatisfaction.",
      "Finally has vacation time and sees a friend travel solo",
    ],
    [
      "AV-32",
      "Which exact phrase might they say to a friend afterward?",
      "Ask real prospects; note hypothesis until verified.",
      "“I want a trip where I don't have to plan anything”",
    ],
  ]),
  exercise("5", "Interests and Experience Psychology", [
    [
      "AV-33",
      "What do they truly enjoy doing during time off?",
      "Activities they actually do, not aesthetic stereotypes.",
      "Live music, art walks, hiking, reading",
    ],
    [
      "AV-34",
      "What destinations, neighborhoods, venues or communities do they choose?",
      "Ask where they already spend time and why.",
      "Local wellness studios, creative workshops, nature weekends",
    ],
    [
      "AV-35",
      "What brands, creators, books, podcasts or social accounts do they actively engage with?",
      "Only record reported sources; don't infer from ethnicity/income.",
      "Follows travel creators and retreat facilitators",
    ],
    [
      "AV-36",
      "What experiences do they save but have not tried?",
      "These can be compelling retreat moments.",
      "Kayaking, sunrise yoga, pottery",
    ],
    [
      "AV-37",
      "What would they happily spend an entire afternoon doing?",
      "Include food, rest, friends, movement, quiet.",
      "Reading near a lake, long dinner with conversation",
    ],
    [
      "AV-38",
      "What kind of group experience feels welcoming or awkward?",
      "Discuss preferred group size, introductions, disclosure, alone time.",
      "Small group chats, no forced sharing circle",
    ],
    [
      "AV-39",
      "What atmosphere do they want from a getaway?",
      "Warm/cosy, active, refined, playful, spiritual, quiet; describe sensory details.",
      "Cabin fireplace, good food and mountain air",
    ],
    [
      "AV-40",
      "What would make the retreat feel worth remembering?",
      "Describe the scene and feeling, not just a list of classes.",
      "A new friend, sunrise view and a tangible takeaway",
    ],
  ]),
  exercise("6", "Purchasing Psychology", [
    [
      "AV-41",
      "When do they normally book travel and experiences?",
      "Lead time, calendar season, paycheck, milestone.",
      "Books after annual bonus or birthday",
    ],
    [
      "AV-42",
      "What other choices would compete for the same budget?",
      "Girls trip, spa, vacation, conference, workshop, staycation.",
      "A luxury weekend or beach trip",
    ],
    [
      "AV-43",
      "What is their realistic spending range for THIS kind of event?",
      "Different from income; use actual purchase data where possible.",
      "Paid $1,800 for a prior experience",
    ],
    [
      "AV-44",
      "Who else influences the purchase?",
      "Partner, friends, household logistics, employer or nobody.",
      "Talks with spouse about travel dates",
    ],
    [
      "AV-45",
      "What are their five strongest objections?",
      "Price, solo travel, sleeping arrangements, uncertainty, time off, cultural fit.",
      "“Will I have to share personal things?”",
    ],
    [
      "AV-46",
      "Which offer details would build trust?",
      "Itinerary, lodging, refunds, facilitator credentials, safety, dietary access.",
      "A sample schedule and real property photos",
    ],
    [
      "AV-47",
      "What difference makes this more valuable than a regular vacation?",
      "Avoid blanket “life-changing” promises.",
      "All logistics handled, meaningful activities and quiet time",
    ],
    [
      "AV-48",
      "What specific image, story, testimony or explanation would make them click?",
      "Match proof to objection and desire.",
      "Video of genuine moments with an honest itinerary",
    ],
    [
      "AV-49",
      "What makes them move from saving a post to placing a deposit?",
      "Describe time-sensitive reason, readiness and practical ease.",
      "Friend commits, payment plan makes it manageable",
    ],
    [
      "AV-50",
      "What might make them choose not to attend even if they like the brand?",
      "A useful non-fit criterion protects both parties.",
      "Doesn't enjoy overnight group events",
    ],
  ]),
  exercise("7", "Offer Alignment", [
    [
      "AV-51",
      "Which retreat outcome maps to their deepest motivation?",
      "Connect an actual available experience to an honest outcome.",
      "Be cared for with staffed meals and restful pacing",
    ],
    [
      "AV-52",
      "Which program blocks should be highlighted, and which should be downplayed?",
      "Marketing emphasis is not a mandatory schedule.",
      "Show nature and rest first; mention workshops later",
    ],
    [
      "AV-53",
      "What accommodations or support make it accessible and comfortable?",
      "Travel guidance, room privacy, diet, pace, accessibility.",
      "Room type options and clear private time",
    ],
    [
      "AV-54",
      "What is the simplest, responsible promise the host can make?",
      "Concrete experience/takeaway, no unverified therapeutic guarantee.",
      "Three nights to rest, connect and try something new",
    ],
    [
      "AV-55",
      "Which three content hooks hold up a mirror without making personal accusations?",
      "Build from daily situations and possibilities.",
      "“When did a vacation last feel like rest?”",
    ],
    [
      "AV-56",
      "Which three joyful/aspirational content moments would be compelling?",
      "Not every advertisement should lead with pain.",
      "Sunrise breakfast, art laughter, fireside dinner",
    ],
    [
      "AV-57",
      "Which FAQ answers would make booking easier?",
      "Address practical buying frictions.",
      "Room privacy, refunds, what if attending alone?",
    ],
  ]),
  exercise("8", "Research / Validation", [
    [
      "AV-58",
      "Which answers came from real audience evidence and which are assumptions?",
      "Tag each source: interview, DM, survey, previous booking, hypothesis.",
      "“Solo traveler concern” from five inquiry replies",
    ],
    [
      "AV-59",
      "Whom can you interview without leading them toward the answer?",
      "Ask about past behavior rather than “Would you buy?”.",
      "Recent clients and people who declined an invitation",
    ],
    [
      "AV-60",
      "What three questions will you ask real people to test this avatar?",
      "Probe experience, motivations, alternatives, price and hesitation.",
      "“Tell me about the last retreat or getaway you paid for”",
    ],
    [
      "AV-61",
      "What observable signals would validate demand?",
      "Inquiry quality, waitlist, deposit conversion, objections, actual purchases.",
      "Five deposits after a clear offer",
    ],
    [
      "AV-62",
      "What should trigger revision of this avatar?",
      "Which repeated patterns contradict initial assumptions?",
      "People buy for adventure rather than deep reflection",
    ],
  ]),
];

const TOTAL_QUESTIONS = EXERCISES.reduce((n, e) => n + e.questions.length, 0);

interface SavedAnswer {
  question_id: string;
  answer: string | null;
  status: string;
}

function AvatarPage() {
  const queryClient = useQueryClient();
  const [, startTransition] = useTransition();
  const { data: saved } = useSuspenseQuery({
    queryKey: ["avatar-responses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("avatar_responses")
        .select("question_id, answer, status");
      if (error) throw error;
      return data as SavedAnswer[];
    },
  });

  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const row of saved ?? []) map[row.question_id] = row.answer ?? "";
    return map;
  });
  const [statuses, setStatuses] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const row of saved ?? []) map[row.question_id] = row.status;
    return map;
  });

  const answeredCount = useMemo(
    () => Object.values(answers).filter((a) => a.trim().length > 0).length,
    [answers],
  );

  const persist = useCallback(
    (questionId: string, answer: string, status: string) => {
      startTransition(() => {
        queryClient.setQueryData<SavedAnswer[]>(["avatar-responses"], (old) => {
          const rest = (old ?? []).filter((r) => r.question_id !== questionId);
          return [...rest, { question_id: questionId, answer, status }];
        });
      });
      supabase
        .from("avatar_responses")
        .upsert({ question_id: questionId, answer, status }, { onConflict: "user_id,question_id" })
        .then(({ error }) => {
          if (error) toast.error("Could not save your answer. Retrying on next edit.");
        });
    },
    [queryClient],
  );

  const markComplete = (questionId: string) => {
    setStatuses((prev) => ({ ...prev, [questionId]: "complete" }));
    persist(questionId, answers[questionId] ?? "", "complete");
    toast.success("Marked complete");
  };

  const progressPercent = Math.round((answeredCount / TOTAL_QUESTIONS) * 100);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link to="/design" search={NO_SEARCH} params={NO_PARAMS}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to Retreat Design
          </Link>
        </Button>
        <h1 className="font-display text-3xl">Know Your Ideal Guest</h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          Work through one exercise at a time. The clearer your picture of your ideal guest, the
          easier every marketing decision becomes. Your answers save automatically as you write.
        </p>
      </div>

      <Card className="bg-gradient-to-br from-card to-muted/30">
        <CardContent className="space-y-3 pt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {answeredCount} of {TOTAL_QUESTIONS} questions have an answer
            </span>
            <span className="font-display font-semibold">{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} />
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="gap-1">
              <Sparkles className="h-3 w-3" /> 9 exercises · 62 questions
            </Badge>
            <Badge variant="outline">For ticketed retreats</Badge>
            <Badge variant="outline">Autosaved</Badge>
          </div>
        </CardContent>
      </Card>

      <Accordion type="multiple" defaultValue={["ex-0", "ex-1"]} className="space-y-4">
        {EXERCISES.map((ex) => {
          const exAnswered = ex.questions.filter(
            (q) => (answers[q.id] ?? "").trim().length > 0,
          ).length;
          return (
            <AccordionItem
              key={ex.number}
              value={`ex-${ex.number}`}
              className="rounded-xl border bg-card px-4"
            >
              <AccordionTrigger className="py-4 hover:no-underline">
                <div className="flex flex-1 items-center justify-between gap-3 text-left">
                  <div>
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">
                      Exercise {ex.number}
                    </span>
                    <p className="font-display text-lg leading-tight">{ex.title}</p>
                  </div>
                  <Badge variant={exAnswered === ex.questions.length ? "default" : "secondary"}>
                    {exAnswered}/{ex.questions.length}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-5 pb-6">
                {ex.questions.map((q, idx) => {
                  const isComplete = statuses[q.id] === "complete";
                  const value = answers[q.id] ?? "";
                  return (
                    <div
                      key={q.id}
                      className={cn(
                        "rounded-lg border p-4 transition-colors",
                        isComplete ? "border-moss/50 bg-moss/5" : "border-border",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2">
                          {isComplete ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-moss" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
                          )}
                          <div>
                            <p className="text-sm font-medium">
                              {q.id}. {q.prompt}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              <span className="font-medium">Guidance:</span> {q.guidance}
                              {q.example ? ` · Example: ${q.example}` : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                      <Textarea
                        className="mt-3 min-h-24 resize-y"
                        placeholder="Write your answer here…"
                        value={value}
                        onChange={(e) => {
                          const v = e.target.value;
                          setAnswers((prev) => ({ ...prev, [q.id]: v }));
                          persist(q.id, v, statuses[q.id] ?? "draft");
                        }}
                        onBlur={() => persist(q.id, value, statuses[q.id] ?? "draft")}
                      />
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          Question {idx + 1} of {ex.questions.length}
                        </span>
                        {!isComplete && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => markComplete(q.id)}
                            disabled={value.trim().length === 0}
                          >
                            Mark complete
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Ready for the next step?</CardTitle>
          <CardDescription>
            Once your avatar work is solid, use it to shape your retreat offer and marketing.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/marketing" search={NO_SEARCH} params={NO_PARAMS}>
              Go to Marketing &amp; Enrollment
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/design" search={NO_SEARCH} params={NO_PARAMS}>
              Back to Retreat Design
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
