import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { resolveAdapter, runPortalPrefillStub } from "@/lib/services/portal-agent";

const bodySchema = z.object({
  attemptId: z.string(),
  agentType: z.string(),
  adapter: z.string().optional(),
  runNow: z.boolean().optional(),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const secret = request.headers.get("x-agent-secret");
  const isAgent = secret === process.env.AGENT_WEBHOOK_SECRET;

  if (!isAgent) {
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const attempt = await prisma.submissionAttempt.findUnique({
    where: { id: parsed.data.attemptId },
    include: { manuscript: true, journal: true },
  });
  if (!attempt) return NextResponse.json({ error: "Attempt not found" }, { status: 404 });

  if (!isAgent && attempt.manuscript.userId !== session!.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const adapter =
    parsed.data.adapter ||
    resolveAdapter(attempt.journal.systemType, attempt.journal.publisher);

  const run = await prisma.agentRun.create({
    data: {
      attemptId: parsed.data.attemptId,
      agentType: parsed.data.agentType,
      adapter,
      status: "PENDING",
    },
  });

  // UI-triggered runs execute the stub immediately
  if (parsed.data.runNow !== false && !isAgent) {
    await prisma.agentRun.update({ where: { id: run.id }, data: { status: "RUNNING" } });
    await prisma.submissionAttempt.update({
      where: { id: attempt.id },
      data: { status: "AGENT_PREFILLING" },
    });

    const result = await runPortalPrefillStub({
      adapter: adapter as "mdpi" | "editorial-manager" | "scholarone" | "medknow" | "elsevier",
      journalName: attempt.journal.name,
    });

    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: "CHECKPOINT",
        checkpoint: result.checkpoint,
        logsJson: JSON.stringify(result.logs),
        screenshots: JSON.stringify(result.screenshots),
      },
    });
    await prisma.submissionAttempt.update({
      where: { id: attempt.id },
      data: { status: "CHECKPOINT" },
    });

    return NextResponse.json({
      runId: run.id,
      status: "CHECKPOINT",
      checkpoint: result.checkpoint,
      logs: result.logs,
    });
  }

  return NextResponse.json({ runId: run.id, status: "PENDING" });
}

export async function PATCH(request: Request) {
  const secret = request.headers.get("x-agent-secret");
  if (secret !== process.env.AGENT_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { runId, status, checkpoint, logs, screenshots } = body;

  await prisma.agentRun.update({
    where: { id: runId },
    data: {
      status,
      checkpoint,
      logsJson: logs ? JSON.stringify(logs) : undefined,
      screenshots: screenshots ? JSON.stringify(screenshots) : undefined,
    },
  });

  if (checkpoint === "user_final_submit" || checkpoint === "physician_final_submit") {
    await prisma.submissionAttempt.update({
      where: { id: body.attemptId },
      data: { status: "CHECKPOINT" },
    });
  }

  return NextResponse.json({ ok: true });
}
