import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { resolveAdapter, runPortalPrefillStub } from "@/lib/services/portal-agent";

/**
 * Start portal pre-fill (Playwright stub) after author approval.
 * Final Submit remains blocked until /submit with confirmation.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const attempt = await prisma.submissionAttempt.findUnique({
    where: { id },
    include: { manuscript: true, journal: true },
  });
  if (!attempt || attempt.manuscript.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!["PHYSICIAN_APPROVED", "AGENT_PREFILLING", "PHYSICIAN_SUBMITTING"].includes(attempt.status)) {
    return NextResponse.json(
      {
        error:
          "Approve the package first. Portal pre-fill requires author approval before any final action.",
      },
      { status: 400 }
    );
  }

  const adapter = resolveAdapter(attempt.journal.systemType, attempt.journal.publisher);

  const run = await prisma.agentRun.create({
    data: {
      attemptId: id,
      agentType: "portal_prefill",
      adapter,
      status: "RUNNING",
    },
  });

  await prisma.submissionAttempt.update({
    where: { id },
    data: { status: "AGENT_PREFILLING" },
  });

  const result = await runPortalPrefillStub({
    adapter,
    journalName: attempt.journal.name,
  });

  await prisma.agentRun.update({
    where: { id: run.id },
    data: {
      status: "CHECKPOINT",
      checkpoint: result.checkpoint,
      logsJson: JSON.stringify(result.logs),
      screenshots: JSON.stringify(result.screenshots),
      durationMs: 200,
    },
  });

  await prisma.submissionAttempt.update({
    where: { id },
    data: { status: "CHECKPOINT" },
  });

  return NextResponse.json({
    ok: true,
    runId: run.id,
    adapter,
    checkpoint: result.checkpoint,
    logs: result.logs,
    note: result.note,
    submissionUrl: attempt.journal.submissionUrl,
  });
}
