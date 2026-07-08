"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { statusLabel } from "@/lib/utils";
import { RejectionPanel } from "@/components/rejection-panel";
import { SrsBreakdown } from "@/components/srs-breakdown";

type Manuscript = {
  id: string;
  title: string | null;
  studyType: string;
  status: string;
  srsScore: number | null;
  srsGate: string | null;
  srsBreakdown: string | null;
  citationReport: string | null;
  integrityReport: string | null;
  extractedJson: string | null;
  pipelines: {
    id: string;
    optimizer: string;
    items: {
      id: string;
      tier: string;
      orderIndex: number;
      fitScore: number | null;
      journal: { id: string; name: string; publisher: string | null };
    }[];
  }[];
  attempts: {
    id: string;
    status: string;
    journal: { name: string };
    packages: { packageType: string; contentJson: string | null }[];
  }[];
  authors: { name: string; isCorresponding: boolean }[];
};

const tierLabels: Record<string, string> = {
  T1_STRETCH: "Stretch",
  T2_PRIMARY: "Best fit",
  T3_FALLBACK: "Fallback",
  T4_SAFETY: "Safety",
};

export function ManuscriptWorkspace({
  manuscript,
  userRole,
}: {
  manuscript: Manuscript;
  userRole: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  let srs: { dimensions?: { dimension: string; score: number; issues: string[] }[]; blockers?: string[] } = {};
  let integrity: { checks?: { label: string; passed: boolean }[] } = {};
  let extracted: { abstract?: string; references?: unknown[] } = {};

  try {
    if (manuscript.srsBreakdown) srs = JSON.parse(manuscript.srsBreakdown);
    if (manuscript.integrityReport) integrity = JSON.parse(manuscript.integrityReport);
    if (manuscript.extractedJson) extracted = JSON.parse(manuscript.extractedJson);
  } catch {
    /* ignore */
  }

  const pipeline = manuscript.pipelines[0];

  async function buildPipeline(mode = "balanced") {
    setLoading("pipeline");
    await fetch(`/api/manuscripts/${manuscript.id}/pipeline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    setLoading(null);
    router.refresh();
  }

  async function generatePackages() {
    setLoading("packages");
    await fetch(`/api/manuscripts/${manuscript.id}/pipeline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generate_packages" }),
    });
    setLoading(null);
    router.refresh();
  }

  async function approveProof(attemptId: string) {
    setLoading(attemptId);
    await fetch(`/api/attempts/${attemptId}/approve`, { method: "POST" });
    setLoading(null);
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{manuscript.title ?? "Untitled manuscript"}</h1>
        <p className="text-muted-foreground">
          {manuscript.studyType.replace("_", " ")} · {manuscript.authors.map((a) => a.name).join(", ")}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Submission Readiness</CardDescription>
            <CardTitle className="text-3xl">{manuscript.srsScore ?? "—"}</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={manuscript.srsGate === "BLOCK" ? "destructive" : "success"}>
              {manuscript.srsGate ?? "Pending"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>References</CardDescription>
            <CardTitle className="text-3xl">{extracted.references?.length ?? 0}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Verified via Crossref/PubMed</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pipeline journals</CardDescription>
            <CardTitle className="text-3xl">{pipeline?.items.length ?? 0}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Waterfall tiers ready</CardContent>
        </Card>
      </div>

      {srs.blockers && srs.blockers.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Fix before submission</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-inside list-disc text-sm">
              {srs.blockers.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {srs.dimensions && srs.dimensions.length > 0 && <SrsBreakdown dimensions={srs.dimensions} />}

      {integrity.checks && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Integrity pre-flight</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {integrity.checks.map((c) => (
              <div key={c.label} className="flex items-center gap-2 text-sm">
                <span>{c.passed ? "✓" : "○"}</span>
                <span className={c.passed ? "" : "text-muted-foreground"}>{c.label}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Journal waterfall pipeline</CardTitle>
          <CardDescription>Sequential submit by default — packages prepared in parallel.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!pipeline ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => buildPipeline("balanced")} disabled={!!loading}>
                {loading === "pipeline" ? "Building…" : "Build pipeline (balanced)"}
              </Button>
              <Button variant="outline" onClick={() => buildPipeline("fast")} disabled={!!loading}>
                Optimize for speed
              </Button>
              <Button variant="outline" onClick={() => buildPipeline("impact")} disabled={!!loading}>
                Optimize for impact
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {pipeline.items.map((item, i) => {
                  const attempt = manuscript.attempts.find((a) => a.journal.name === item.journal.name);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-muted-foreground">{i + 1}.</span>
                          <span className="font-medium">{item.journal.name}</span>
                          <Badge variant="outline">{tierLabels[item.tier] ?? item.tier}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Fit {Math.round(item.fitScore ?? 0)}% · {item.journal.publisher}
                        </p>
                      </div>
                      {attempt && (
                        <Badge
                          variant={
                            attempt.status === "AWAITING_RESEARCHER_PROOF"
                              ? "warning"
                              : attempt.status === "SUBMITTED" || attempt.status === "ACCEPTED"
                                ? "success"
                                : attempt.status === "REJECTED"
                                  ? "destructive"
                                  : attempt.status === "DRAFT"
                                    ? "outline"
                                    : "default"
                          }
                        >
                          {statusLabel(attempt.status)}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
              {manuscript.attempts.length === 0 && (
                <Button onClick={generatePackages} disabled={!!loading}>
                  {loading === "packages" ? "Generating…" : "Generate all journal packages"}
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {manuscript.attempts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Packages & approvals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {manuscript.attempts.map((attempt) => (
              <div key={attempt.id} className="rounded-lg border p-4 space-y-3">
                <div className="flex justify-between">
                  <h3 className="font-medium">{attempt.journal.name}</h3>
                  <Badge>{statusLabel(attempt.status)}</Badge>
                </div>
                {attempt.packages.map((pkg) => {
                  if (pkg.packageType !== "cover_letter" || !pkg.contentJson) return null;
                  const { text } = JSON.parse(pkg.contentJson);
                  return (
                    <pre key={pkg.packageType} className="max-h-40 overflow-auto rounded bg-muted p-3 text-xs whitespace-pre-wrap">
                      {text}
                    </pre>
                  );
                })}
                {attempt.status === "AWAITING_RESEARCHER_PROOF" && (
                  <Button size="sm" onClick={() => approveProof(attempt.id)} disabled={loading === attempt.id}>
                    Approve PDF proof
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <RejectionPanel
        manuscriptId={manuscript.id}
        submittedAttempts={manuscript.attempts}
      />

      {extracted.abstract && (
        <Card>
          <CardHeader>
            <CardTitle>Extracted abstract</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">{extracted.abstract}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
