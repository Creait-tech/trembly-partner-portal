import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Construction } from "lucide-react";

export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 font-display text-3xl">{title}</h1>
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 text-accent">
            <Construction className="h-7 w-7" />
          </div>
          <div>
            <h2 className="font-display text-xl">{title}</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function makeComingSoonRoute<T extends string>(path: T, title: string, description: string) {
  return createFileRoute(path as never)({
    head: () => ({
      meta: [
        { title: `${title} — Trembly Bald` },
        { name: "description", content: description },
        { property: "og:title", content: `${title} — Trembly Bald` },
        { property: "og:description", content: description },
      ],
    }),
    component: () => <ComingSoon title={title} description={description} />,
  });
}
