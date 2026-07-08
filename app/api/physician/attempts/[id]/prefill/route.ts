import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["PHYSICIAN", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  await prisma.agentRun.create({
    data: {
      attemptId: id,
      agentType: "portal_prefill",
      adapter: "editorial-manager",
      status: "CHECKPOINT",
      checkpoint: "physician_final_submit",
      logsJson: JSON.stringify(["Pre-fill simulated — connect Playwright worker in production"]),
    },
  });

  await prisma.submissionAttempt.update({
    where: { id },
    data: { status: "CHECKPOINT" },
  });

  return NextResponse.json({ ok: true, checkpoint: "physician_final_submit" });
}
