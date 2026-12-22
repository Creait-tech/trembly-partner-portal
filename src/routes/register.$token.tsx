// Public guest registration. Reached only through the link a host shares.
// No account, no sidebar. It can read the retreat's name and dates and add one guest;
// it cannot see the guest list or anything else.
import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { CheckCircle2, Loader2, Mountain } from "lucide-react";
import { db, errorMessage } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/register/$token")({
  head: () => ({
    meta: [
      { title: "Retreat registration — Trembly Bald" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: RegisterPage,
});

interface RegistrationInfo {
  name: string;
  arrival_date: string | null;
  departure_date: string | null;
  open: boolean;
  note: string | null;
  full: boolean;
  room_types: { id: string; name: string; description: string | null }[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function RegisterPage() {
  const { token } = Route.useParams();
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const { data: info, isLoading } = useQuery({
    queryKey: ["registration", token],
    queryFn: async () => {
      if (!UUID.test(token)) return null;
      const { data, error: e } = await db.rpc("registration_info", { _token: token });
      if (e) throw new Error(e.message);
      return (data as RegistrationInfo | null) ?? null;
    },
    retry: false,
  });

  const field = (key: string) => ({
    value: form[key] ?? "",
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data, error: err } = await db.rpc("register_guest", { _token: token, _payload: form });
      if (err) throw new Error(err.message);
      setResult((data as { status: string }).status);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const dates =
    info?.arrival_date && info.departure_date
      ? `${format(parseISO(info.arrival_date), "EEEE, MMMM d")} to ${format(parseISO(info.departure_date), "EEEE, MMMM d, yyyy")}`
      : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-forest to-[oklch(0.18_0.04_152)] px-4 py-10">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-6 flex items-center justify-center gap-3 text-cream">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-terracotta text-white">
            <Mountain className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="font-display text-lg font-semibold">Trembly Bald</p>
            <p className="text-xs text-cream/70">Toccoa, Georgia</p>
          </div>
        </div>

        <Card className="border-0 shadow-2xl">
          {isLoading ? (
            <CardContent className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </CardContent>
          ) : !info ? (
            <CardContent className="py-12 text-center">
              <h1 className="font-display text-xl">This link is not working</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Check the link with your retreat host and try again.
              </p>
            </CardContent>
          ) : result ? (
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <CheckCircle2 className="h-10 w-10 text-primary" />
              <h1 className="font-display text-xl">
                {result === "waitlist"
                  ? "You are on the waitlist"
                  : result === "already_registered"
                    ? "You are already registered"
                    : "You are registered"}
              </h1>
              <p className="max-w-sm text-sm text-muted-foreground">
                {result === "waitlist"
                  ? `${info.name} is full right now. Your host will reach out if a spot opens.`
                  : `Your host has your details for ${info.name} and will be in touch with next steps.`}
              </p>
            </CardContent>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="font-display text-2xl text-foreground">{info.name}</CardTitle>
                <CardDescription>
                  {dates ?? "Dates to be announced"}
                  {info.note && <span className="mt-2 block text-foreground/80">{info.note}</span>}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!info.open ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Registration is not open right now. Check back with your retreat host.
                  </p>
                ) : (
                  <form onSubmit={submit} className="space-y-4">
                    {info.full && (
                      <p className="rounded-lg bg-muted p-3 text-sm">
                        This retreat is full. You can still sign up to join the waitlist.
                      </p>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="r-name">Full name</Label>
                        <Input id="r-name" required minLength={2} autoComplete="name" {...field("full_name")} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="r-email">Email</Label>
                        <Input id="r-email" type="email" required autoComplete="email" {...field("email")} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="r-phone">Mobile phone</Label>
                        <Input id="r-phone" type="tel" autoComplete="tel" {...field("phone")} />
                      </div>
                      {info.room_types.length > 0 && (
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="r-room">Room preference</Label>
                          <Select
                            value={form["accommodation_category_id"] ?? ""}
                            onValueChange={(v) => setForm((f) => ({ ...f, accommodation_category_id: v }))}
                          >
                            <SelectTrigger id="r-room">
                              <SelectValue placeholder="No preference" />
                            </SelectTrigger>
                            <SelectContent>
                              {info.room_types.map((r) => (
                                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground">
                            Your host confirms rooms. This is a request, not a booking.
                          </p>
                        </div>
                      )}
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="r-roommate">Rooming with someone?</Label>
                        <Input id="r-roommate" placeholder="Their name, if so" {...field("roommate_request")} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="r-diet">Dietary needs</Label>
                        <Input id="r-diet" placeholder="Vegetarian, gluten free..." {...field("dietary")} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="r-allergy">Allergies</Label>
                        <Input id="r-allergy" {...field("allergies")} />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="r-access">Accessibility or mobility needs</Label>
                        <Textarea
                          id="r-access"
                          rows={2}
                          placeholder="The cabins are historic, with stairs and uneven ground. Tell us what would help."
                          {...field("accessibility")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="r-ec">Emergency contact</Label>
                        <Input id="r-ec" {...field("emergency_contact_name")} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="r-ecp">Their phone</Label>
                        <Input id="r-ecp" type="tel" {...field("emergency_contact_phone")} />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="r-arrival">How are you getting here?</Label>
                        <Input id="r-arrival" placeholder="Driving, flying into Atlanta..." {...field("arrival_notes")} />
                      </div>
                    </div>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <Button type="submit" className="w-full" disabled={busy}>
                      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {info.full ? "Join the waitlist" : "Register"}
                    </Button>
                    <p className="text-center text-xs text-muted-foreground">
                      Your details go to your retreat host and the Trembly Bald team, and are used
                      only for this retreat.
                    </p>
                  </form>
                )}
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
