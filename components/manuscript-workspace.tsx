"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { statusLabel } from "@/lib/utils";
import { RejectionPanel } from "@/components/rejection-panel";
import { SrsBreakdown } from "@/components/srs-breakdown";

type Package = {
  id: string;
  packageType: string;
  contentJson: string | null;
  storagePath: string | null;
};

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
    mode: string;
    items: {
      id: string;
      tier: string;
      orderIndex: number;
      fitScore: number | null;
      journal: { id: string; name: string; publisher: string | null; submissionUrl: string | null };
    }[];
  }[];
  attempts: {
    id: string;
    status: string;
    journal: { name: string; publisher: string | null; submissionUrl: string | null; systemType: string | null };
    packages: Package[];
    agentRuns: { id: string; status: string; adapter: string | null; checkpoint: string | null; logsJson: string | null }[];
  }[];
  authors: { name: string; isCorresponding: boolean }[];
};

const tierLabels: Record<string, string> = {
  T1_STRETCH: "Stretch",
  T2_PRIMARY: "Best fit",
  T3_FALLBACK: "Fallback",
  T4_SAFETY: "Safety",
};

const STUDY_LABELS: Record<string, string> = {
  RCT: "Randomized trial (auto-detected)",
  COHORT: "Observational / cohort (auto-detected)",
  SYSTEMATIC_REVIEW: "Systematic review (auto-detected)",
  CASE_REPORT: "Case report (auto-detected)",
  DIAGNOSTIC: "Diagnostic accuracy (auto-detected)",
  OTHER: "Other (auto-detected)",
};

const DOWNLOADABLE = [
  "cover_letter",
  "equator_checklist",
  "publisher_guidelines",
  "format_manifest",
  "supplementary_checklist",
  "cover_letter_txt",
  "compliance",
];

export function ManuscriptWorkspace({ manuscript }: { manuscript: Manuscript }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [outreach, setOutreach] = useState<{
    draft: { to: string; subject: string; body: string };
    gmail: { configured: boolean; authUrl: string | null; message: string };
  } | null>(null);
  const [monitor, setMonitor] = useState<{
    monitoring: { status: string; message: string; authUrl: string | null };
  } | null>(null);
  const [agentLogs, setAgentLogs] = useState<string[]>([]);
  const [confirmId, setConfirmId] = useState("");

  let srs: { dimensions?: { dimension: string; score: number; issues: string[] }[]; blockers?: string[] } = {};
  let integrity: { checks?: { label: string; passed: boolean }[] } = {};
  let extracted: {
    abstract?: string;
    references?: unknown[];
    studyTypeHint?: string;
    equator?: { guideline?: string; score?: number; blockers?: string[] };
  } = {};

  try {
    if (manuscript.srsBreakdown) srs = JSON.parse(manuscript.srsBreakdown);
    if (manuscript.integrityReport) integrity = JSON.parse(manuscript.integrityReport);
    if (manuscript.extractedJson) extracted = JSON.parse(manuscript.extractedJson);
  } catch {
    /* ignore */
  }

  const pipeline = manuscript.pipelines[0];

  async function runAutoPipeline() {
    setLoading("auto");
    await fetch(`/api/manuscripts/${manuscript.id}/pipeline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "balanced" }),
    });
    await fetch(`/api/manuscripts/${manuscript.id}/pipeline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generate_packages" }),
    });
    setLoading(null);
    router.refresh();
  }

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
    setLoading(`approve-${attemptId}`);
    await fetch(`/api/attempts/${attemptId}/approve`, { method: "POST" });
    setLoading(null);
    router.refresh();
  }

  async function startPrefill(attemptId: string) {
    setLoading(`prefill-${attemptId}`);
    setAgentLogs([]);
    const res = await fetch(`/api/attempts/${attemptId}/prefill`, { method: "POST" });
    const data = await res.json();
    if (data.logs) setAgentLogs(data.logs);
    setLoading(null);
    router.refresh();
  }

  async function finalSubmit(attemptId: string) {
    setLoading(`submit-${attemptId}`);
    await fetch(`/api/attempts/${attemptId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmationId: confirmId || `STUB-${Date.now()}` }),
    });
    setLoading(null);
    setConfirmId("");
    router.refresh();
  }

  async function loadOutreach(attemptId: string) {
    setLoading(`outreach-${attemptId}`);
    const res = await fetch(`/api/outreach?attemptId=${attemptId}`);
    const data = await res.json();
    setOutreach(data);
    setLoading(null);
  }

  async function loadMonitoring() {
    setLoading("monitor");
    const res = await fetch(`/api/monitoring/rejections?manuscriptId=${manuscript.id}`);
    setMonitor(await res.json());
    setLoading(null);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{manuscript.title ?? "Untitled manuscript"}</h1>
        <p className="text-muted-foreground">
          {STUDY_LABELS[manuscript.studyType] ?? manuscript.studyType} ·{" "}
          {manuscript.authors.map((a) => a.name).join(", ")}
        </p>
        {extracted.equator?.guideline && (
          <p className="mt-1 text-sm text-muted-foreground">
            EQUATOR: {extracted.equator.guideline} · score {extracted.equator.score ?? "—"}%
          </p>
        )}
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
            <CardDescription>Study type</CardDescription>
            <CardTitle className="text-xl">{manuscript.studyType.replace(/_/g, " ")}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Auto-detected from manuscript</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pipeline journals</CardDescription>
            <CardTitle className="text-3xl">{pipeline?.items.length ?? 0}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            MDPI · Springer · Wiley · Medknow
          </CardContent>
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
          <CardTitle>Journal pipeline</CardTitle>
          <CardDescription>
            Packages prepared in parallel. Final submit only after you approve — one journal at a time.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!pipeline ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={runAutoPipeline} disabled={!!loading}>
                {loading === "auto" ? "Running pipeline…" : "Build pipeline & generate packages"}
              </Button>
              <Button variant="outline" onClick={() => buildPipeline("fast")} disabled={!!loading}>
                Speed focus
              </Button>
              <Button variant="outline" onClick={() => buildPipeline("impact")} disabled={!!loading}>
                Impact focus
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
            <CardTitle>Packages, approve & submit</CardTitle>
            <CardDescription>
              Download files → approve → portal pre-fill → final submit (approval gate).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {manuscript.attempts.map((attempt) => {
              const cover = attempt.packages.find((p) => p.packageType === "cover_letter");
              let coverPreview = "";
              try {
                if (cover?.contentJson) coverPreview = JSON.parse(cover.contentJson).text?.slice(0, 500) ?? "";
              } catch {
                /* ignore */
              }
              const latestRun = attempt.agentRuns[0];

              return (
                <div key={attempt.id} className="space-y-3 rounded-lg border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-medium">{attempt.journal.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {attempt.journal.publisher}
                        {attempt.journal.systemType ? ` · ${attempt.journal.systemType}` : ""}
                      </p>
                    </div>
                    <Badge>{statusLabel(attempt.status)}</Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {attempt.packages
                      .filter((p) => DOWNLOADABLE.includes(p.packageType))
                      .map((pkg) => (
                        <a
                          key={pkg.id}
                          href={`/api/attempts/${attempt.id}/packages/${pkg.id}/download`}
                          className="inline-flex h-8 items-center rounded-md border px-3 text-xs hover:bg-muted"
                        >
                          Download {pkg.packageType.replace(/_/g, " ")}
                        </a>
                      ))}
                  </div>

                  {coverPreview && (
                    <pre className="max-h-32 overflow-auto rounded bg-muted p-3 text-xs whitespace-pre-wrap">
                      {coverPreview}
                      {coverPreview.length >= 500 ? "…" : ""}
                    </pre>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {(attempt.status === "AWAITING_RESEARCHER_PROOF" || attempt.status === "DRAFT") && (
                      <Button
                        size="sm"
                        onClick={() => approveProof(attempt.id)}
                        disabled={loading === `approve-${attempt.id}`}
                      >
                        {loading === `approve-${attempt.id}` ? "Approving…" : "Approve package"}
                      </Button>
                    )}

                    {["PHYSICIAN_APPROVED", "AGENT_PREFILLING"].includes(attempt.status) && (
                      <Button
                        size="sm"
                        onClick={() => startPrefill(attempt.id)}
                        disabled={!!loading}
                      >
                        {loading === `prefill-${attempt.id}`
                          ? "Running agent…"
                          : "Run portal pre-fill (Playwright stub)"}
                      </Button>
                    )}

                    {attempt.status === "CHECKPOINT" && (
                      <>
                        <input
                          className="h-9 min-w-[200px] flex-1 rounded-md border px-3 text-sm"
                          placeholder="Portal confirmation ID (or leave blank for stub)"
                          value={confirmId}
                          onChange={(e) => setConfirmId(e.target.value)}
                        />
                        <Button
                          size="sm"
                          onClick={() => finalSubmit(attempt.id)}
                          disabled={loading === `submit-${attempt.id}`}
                        >
                          {loading === `submit-${attempt.id}` ? "Submitting…" : "Final submit"}
                        </Button>
                        {attempt.journal.submissionUrl && (
                          <a
                            href={attempt.journal.submissionUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center rounded-md border px-3 text-sm"
                          >
                            Open portal
                          </a>
                        )}
                      </>
                    )}

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => loadOutreach(attempt.id)}
                      disabled={!!loading}
                    >
                      Editor email draft
                    </Button>
                  </div>

                  {latestRun && (
                    <p className="text-xs text-muted-foreground">
                      Last agent: {latestRun.adapter} · {latestRun.status}
                      {latestRun.checkpoint ? ` · ${latestRun.checkpoint}` : ""}
                    </p>
                  )}
                </div>
              );
            })}

            {agentLogs.length > 0 && (
              <pre className="max-h-40 overflow-auto rounded bg-muted p-3 text-xs">
                {agentLogs.join("\n")}
              </pre>
            )}
          </CardContent>
        </Card>
      )}

      {outreach && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Editor outreach draft</CardTitle>
            <CardDescription>{outreach.gmail.message}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              <strong>To:</strong> {outreach.draft.to}
            </p>
            <p>
              <strong>Subject:</strong> {outreach.draft.subject}
            </p>
            <pre className="max-h-48 overflow-auto rounded bg-muted p-3 text-xs whitespace-pre-wrap">
              {outreach.draft.body}
            </pre>
            {outreach.gmail.authUrl ? (
              <a href={outreach.gmail.authUrl}>
                <Button size="sm">Connect Gmail</Button>
              </a>
            ) : (
              <p className="text-xs text-muted-foreground">
                Copy the draft manually, or set GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET in .env.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rejection monitoring</CardTitle>
          <CardDescription>Stub for Gmail-based decision email polling.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button size="sm" variant="outline" onClick={loadMonitoring} disabled={!!loading}>
            {loading === "monitor" ? "Checking…" : "Check monitoring status"}
          </Button>
          {monitor && (
            <div className="text-sm text-muted-foreground space-y-2">
              <p>{monitor.monitoring.message}</p>
              {monitor.monitoring.authUrl && (
                <a href="/api/integrations/gmail" className="text-primary underline">
                  Start Gmail OAuth
                </a>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <RejectionPanel manuscriptId={manuscript.id} submittedAttempts={manuscript.attempts} />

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
