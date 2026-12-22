import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { HostChrome, SampleNote } from "@/components/mock/mock-chrome";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useMock } from "@/lib/mock/mock-context";
import { RETREAT, SAMPLE_ROOMS } from "@/lib/mock/fixtures";

export const Route = createFileRoute("/mock/guests")({
  head: () => ({
    meta: [
      { title: "Guests & Rooming — The Reset Retreat (Staff Preview)" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Sample guest roster and rooming for The Reset Retreat, a fictional preview.",
      },
      { property: "og:title", content: "Guests & Rooming — The Reset Retreat" },
      {
        property: "og:description",
        content: "Sample guest roster for a fictional retreat preview.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MockGuestsPage,
});

function MockGuestsPage() {
  return (
    <HostChrome>
      <GuestsContent />
    </HostChrome>
  );
}

function GuestsContent() {
  const { state, addGuest, assignRoom, setWaiver, removeGuest } = useMock();
  const [newName, setNewName] = useState("");
  const [newRoom, setNewRoom] = useState("");
  const [waiverId, setWaiverId] = useState<string | null>(null);

  function handleAdd() {
    const name = newName.trim();
    if (!name) return;
    addGuest(name, newRoom.trim() || null);
    setNewName("");
    setNewRoom("");
  }

  const assigned = state.guests.filter((g) => g.room).length;
  const waivers = state.guests.filter((g) => g.waiverComplete).length;
  const waiverGuest = waiverId ? (state.guests.find((g) => g.id === waiverId) ?? null) : null;

  return (
    <div className="space-y-6">
      <datalist id="sample-rooms">
        {SAMPLE_ROOMS.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>

      <div className="space-y-2">
        <h1 className="font-display text-3xl">Guests &amp; Rooming</h1>
        <p className="text-sm text-muted-foreground">
          Sample roster for {RETREAT.name}. Add a guest, assign a sample room, and track waiver
          status. Demo only — no live room inventory or syncing.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Guests" value={state.guests.length} />
        <Stat label="Rooms assigned" value={assigned} />
        <Stat label="Waivers complete" value={waivers} />
      </div>

      {/* Add guest */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Add a guest</CardTitle>
          <CardDescription>Fictional guest for the demo roster.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="grid w-full max-w-xs gap-2">
            <Label htmlFor="g-name">Guest name</Label>
            <Input
              id="g-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Jamie Rivers"
            />
          </div>
          <div className="grid w-full max-w-xs gap-2">
            <Label htmlFor="g-room">Sample room</Label>
            <Input
              id="g-room"
              list="sample-rooms"
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              placeholder="Optional"
            />
          </div>
          <Button onClick={handleAdd} disabled={!newName.trim()}>
            <Plus className="mr-2 h-4 w-4" />
            Add guest
          </Button>
        </CardContent>
      </Card>

      {/* Waiver simulation */}
      {waiverGuest && (
        <Card className="border-accent/60">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Guest-view simulation (demo)</CardTitle>
            <CardDescription>For {waiverGuest.name}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              This is a demonstration only. No legal waiver text, signature, or personal contact
              details are collected or sent. Completing this only updates the demo waiver status.
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setWaiver(waiverGuest.id, true);
                  setWaiverId(null);
                }}
              >
                <ShieldCheck className="mr-2 h-4 w-4" />
                Mark waiver complete (demo)
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setWaiverId(null)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Roster */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg">Roster</CardTitle>
          <CardDescription>
            Room assignments and waiver status are independent demo columns.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Guest</th>
                  <th className="py-2 pr-3 font-medium">Room assigned</th>
                  <th className="py-2 pr-3 font-medium">Waiver status</th>
                  <th className="py-2 pr-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.guests.map((g) => (
                  <tr key={g.id} className="border-b border-border/60">
                    <td className="py-2 pr-3 font-medium">{g.name}</td>
                    <td className="py-2 pr-3">
                      <Input
                        list="sample-rooms"
                        value={g.room ?? ""}
                        placeholder="Unassigned"
                        onChange={(e) => assignRoom(g.id, e.target.value || null)}
                        className="h-8 max-w-[160px]"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      {g.waiverComplete ? (
                        <Badge className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Complete
                        </Badge>
                      ) : (
                        <Badge variant="outline">Pending</Badge>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {!g.waiverComplete && (
                          <Button size="sm" variant="outline" onClick={() => setWaiverId(g.id)}>
                            <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                            Guest view
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${g.name}`}
                          onClick={() => removeGuest(g.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <SampleNote>
        Sample roster and room labels for demonstration. No live room inventory or syncing.
      </SampleNote>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-2xl font-semibold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
