import Link from "next/link";
import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { statusLabel, formatRelativeDate } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await requireSession();

  const manuscripts = await prisma.manuscript.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      attempts: { include: { journal: true }, orderBy: { updatedAt: "desc" } },
      pipelines: { include: { items: true } },
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My submissions</h1>
          <p className="text-muted-foreground">Upload once → auto pipeline → approve → packages ready.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/upload">
            <Button variant="outline">Upload</Button>
          </Link>
          <form action="/api/demo/sample" method="POST">
            <Button type="submit">Try sample paper</Button>
          </form>
        </div>
      </div>

      {manuscripts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <p className="max-w-md text-muted-foreground">
              No manuscripts yet. Upload your paper or load our sample RCT to see the full pipeline in under a minute.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <form action="/api/demo/sample" method="POST">
                <Button type="submit">Load sample manuscript</Button>
              </form>
              <Link href="/upload">
                <Button variant="outline">Upload your own</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {manuscripts.map((m) => {
            const active = m.attempts.find((a) =>
              [
                "SUBMITTED",
                "AWAITING_RESEARCHER_PROOF",
                "PHYSICIAN_APPROVED",
                "CHECKPOINT",
                "AGENT_PREFILLING",
              ].includes(a.status)
            );
            const pipelineCount = m.pipelines[0]?.items.length ?? 0;
            const submittedCount = m.attempts.filter(
              (a) => a.status === "SUBMITTED" || a.status === "ACCEPTED"
            ).length;
            const progress = pipelineCount ? (submittedCount / pipelineCount) * 100 : 0;
            const needsAction = m.attempts.some((a) =>
              ["AWAITING_RESEARCHER_PROOF", "CHECKPOINT", "PHYSICIAN_APPROVED"].includes(a.status)
            );

            let velocity = { hoursSavedVsDiy: 0 };
            try {
              velocity = m.velocityStats ? JSON.parse(m.velocityStats) : velocity;
            } catch {
              /* ignore */
            }

            return (
              <Card key={m.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{m.title ?? "Untitled manuscript"}</CardTitle>
                      <CardDescription>
                        {m.studyType.replace("_", " ")} · Updated {formatRelativeDate(m.updatedAt)}
                      </CardDescription>
                    </div>
                    {m.srsScore != null && (
                      <Badge
                        variant={
                          m.srsGate === "BLOCK" ? "destructive" : m.srsGate === "WARN" ? "warning" : "success"
                        }
                      >
                        SRS {Math.round(m.srsScore)}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                      <span>
                        {active
                          ? `Active: ${active.journal.name} — ${statusLabel(active.status)}`
                          : pipelineCount
                            ? `Pipeline: ${submittedCount} of ${pipelineCount} journals`
                            : "Build your journal pipeline"}
                      </span>
                      {needsAction && <span className="font-medium text-amber-600">Action needed</span>}
                    </div>
                    {pipelineCount > 0 && <Progress value={progress} />}
                  </div>
                  {velocity.hoursSavedVsDiy > 0 && (
                    <p className="text-xs text-muted-foreground">
                      ~{velocity.hoursSavedVsDiy}h saved vs DIY formatting
                    </p>
                  )}
                  <Link href={`/manuscripts/${m.id}`}>
                    <Button variant="outline" size="sm">
                      {needsAction ? "Review & approve →" : "View pipeline →"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
