"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";

export function RejectionPanel({
  manuscriptId,
  submittedAttempts,
}: {
  manuscriptId: string;
  submittedAttempts: { id: string; journal: { name: string }; status: string }[];
}) {
  const router = useRouter();
  const [attemptId, setAttemptId] = useState(submittedAttempts[0]?.id ?? "");
  const [letter, setLetter] = useState(
    "Thank you for your submission. After editorial review, we feel this manuscript would be better suited for a specialty diabetes journal rather than our general medicine readership. The methodology appears sound."
  );
  const [result, setResult] = useState<{
    analysis: { type: string; summary: string; nextAction: string };
    cascade: { toJournal: string; rationale: string } | null;
    nextJournal: { journalName: string } | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const eligible = submittedAttempts.filter((a) => a.status === "SUBMITTED");
  if (eligible.length === 0) return null;

  async function handleReject() {
    setLoading(true);
    const res = await fetch("/api/rejections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId, letterText: letter, manuscriptId }),
    });
    const data = await res.json();
    setResult(data);
    setLoading(false);
    router.refresh();
  }

  return (
    <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20">
      <CardHeader>
        <CardTitle className="text-base">Simulate rejection → next journal</CardTitle>
        <CardDescription>
          Paste a decision letter. AI classifies it and queues the next journal in your pipeline.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!result ? (
          <>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={attemptId}
              onChange={(e) => setAttemptId(e.target.value)}
            >
              {eligible.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.journal.name}
                </option>
              ))}
            </select>
            <Textarea value={letter} onChange={(e) => setLetter(e.target.value)} rows={4} />
            <Button onClick={handleReject} disabled={loading || !letter.trim()}>
              {loading ? "Processing…" : "Process rejection & advance pipeline"}
            </Button>
          </>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <Badge variant="warning">{result.analysis.type.replace(/_/g, " ")}</Badge>
            </div>
            <p>{result.analysis.summary}</p>
            <p className="text-muted-foreground">{result.analysis.nextAction}</p>
            {result.cascade && (
              <p className="rounded-md border bg-background p-3">
                <strong>Cascade option:</strong> Transfer to {result.cascade.toJournal} — {result.cascade.rationale}
              </p>
            )}
            {result.nextJournal ? (
              <p className="font-medium text-primary">
                ✓ Next journal queued: {result.nextJournal.journalName} — physician notified
              </p>
            ) : (
              <p className="text-muted-foreground">No more journals in pipeline.</p>
            )}
            <Button variant="outline" size="sm" onClick={() => setResult(null)}>
              Process another
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
