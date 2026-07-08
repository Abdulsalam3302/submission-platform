"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { statusLabel } from "@/lib/utils";

type Attempt = {
  id: string;
  status: string;
  tier: string | null;
  journal: { name: string; publisher: string | null };
  manuscript: { id: string; title: string | null; studyType: string; srsScore: number | null };
  packages: { packageType: string; contentJson: string | null }[];
};

const QA_ITEMS = [
  "CONSORT/STROBE/PRISMA checklist reviewed",
  "Trial registration verified",
  "ICMJE authorship criteria met",
  "Cover letter claims match manuscript",
  "No retracted citations",
  "Parallel submission ethics (if applicable)",
];

export function PhysicianQueue({ attempts }: { attempts: Attempt[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean[]>>({});

  function toggleCheck(attemptId: string, index: number) {
    setChecked((prev) => {
      const arr = [...(prev[attemptId] ?? QA_ITEMS.map(() => false))];
      arr[index] = !arr[index];
      return { ...prev, [attemptId]: arr };
    });
  }

  const allChecked = (attemptId: string) => {
    const arr = checked[attemptId] ?? [];
    return arr.length === QA_ITEMS.length && arr.every(Boolean);
  };

  async function approveReview(attemptId: string) {
    setLoading(attemptId);
    await fetch(`/api/physician/attempts/${attemptId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checklist: checked[attemptId], approved: true }),
    });
    setLoading(null);
    router.refresh();
  }

  async function startAgentPrefill(attemptId: string) {
    setLoading(`agent-${attemptId}`);
    await fetch("/api/internal/agent-runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId, agentType: "portal_prefill", adapter: "editorial-manager" }),
    });
    await fetch(`/api/physician/attempts/${attemptId}/prefill`, { method: "POST" });
    setLoading(null);
    router.refresh();
  }

  async function confirmSubmit(attemptId: string, confirmationId: string) {
    setLoading(`submit-${attemptId}`);
    await fetch(`/api/physician/attempts/${attemptId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmationId }),
    });
    setLoading(null);
    router.refresh();
  }

  if (attempts.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">No cases in queue.</CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {attempts.map((attempt) => (
        <Card key={attempt.id}>
          <CardHeader>
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <CardTitle className="text-base">{attempt.manuscript.title ?? "Untitled"}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  → {attempt.journal.name} · SRS {attempt.manuscript.srsScore ?? "—"}
                </p>
              </div>
              <Badge>{statusLabel(attempt.status)}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {attempt.status === "AWAITING_PHYSICIAN_REVIEW" && (
              <>
                <ul className="space-y-2 text-sm">
                  {QA_ITEMS.map((item, i) => (
                    <li key={item} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={(checked[attempt.id] ?? [])[i] ?? false}
                        onChange={() => toggleCheck(attempt.id, i)}
                      />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button
                  size="sm"
                  disabled={!allChecked(attempt.id) || loading === attempt.id}
                  onClick={() => approveReview(attempt.id)}
                >
                  Approve & request researcher proof
                </Button>
              </>
            )}
            {attempt.status === "PHYSICIAN_SUBMITTING" && (
              <Button size="sm" onClick={() => startAgentPrefill(attempt.id)} disabled={!!loading}>
                Start portal pre-fill (Playwright)
              </Button>
            )}
            {attempt.status === "CHECKPOINT" && (
              <ConfirmSubmitForm
                attemptId={attempt.id}
                loading={loading === `submit-${attempt.id}`}
                onSubmit={confirmSubmit}
              />
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ConfirmSubmitForm({
  attemptId,
  loading,
  onSubmit,
}: {
  attemptId: string;
  loading: boolean;
  onSubmit: (id: string, conf: string) => void;
}) {
  const [conf, setConf] = useState("");
  return (
    <div className="flex flex-wrap gap-2">
      <input
        className="h-9 flex-1 rounded-md border px-3 text-sm"
        placeholder="Confirmation ID from journal portal"
        value={conf}
        onChange={(e) => setConf(e.target.value)}
      />
      <Button size="sm" disabled={!conf || loading} onClick={() => onSubmit(attemptId, conf)}>
        Log submission
      </Button>
    </div>
  );
}
