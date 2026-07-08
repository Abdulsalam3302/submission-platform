import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const bodySchema = z.object({
  attemptId: z.string(),
  agentType: z.string(),
  adapter: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const secret = request.headers.get("x-agent-secret");
  const isAgent = secret === process.env.AGENT_WEBHOOK_SECRET;

  if (!isAgent && session.user.role === "RESEARCHER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const run = await prisma.agentRun.create({
    data: {
      attemptId: parsed.data.attemptId,
      agentType: parsed.data.agentType,
      adapter: parsed.data.adapter,
      status: "PENDING",
    },
  });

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

  if (checkpoint === "physician_final_submit") {
    await prisma.submissionAttempt.update({
      where: { id: body.attemptId },
      data: { status: "CHECKPOINT" },
    });
  }

  return NextResponse.json({ ok: true });
}
