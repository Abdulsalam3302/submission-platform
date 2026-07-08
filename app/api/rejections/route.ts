import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { classifyRejection } from "@packages/rejection-dna";
import { suggestCascade } from "@packages/cascade-router";
import { prisma } from "@/lib/db";
import { advancePipelineAfterRejection } from "@/lib/services/manuscript";
import { computeVelocityStats } from "@packages/velocity";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { attemptId, letterText, manuscriptId } = await request.json();
  const attempt = await prisma.submissionAttempt.findUnique({
    where: { id: attemptId },
    include: { journal: true, manuscript: true },
  });
  if (!attempt) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const analysis = classifyRejection(letterText);
  const cascade = suggestCascade(
    attempt.journal.publisher ?? "",
    attempt.journal.name,
    analysis.type
  );

  await prisma.rejectionRecord.create({
    data: {
      attemptId,
      type: analysis.type,
      letterText,
      parsedAction: analysis.nextAction,
      cascadeSuggested: !!cascade,
    },
  });

  await prisma.submissionAttempt.update({
    where: { id: attemptId },
    data: { status: "REJECTED", decidedAt: new Date() },
  });

  let nextJournal = null;
  if (!analysis.blockResubmit) {
    nextJournal = await advancePipelineAfterRejection(
      manuscriptId ?? attempt.manuscriptId,
      attemptId
    );
  }

  const attemptCount = await prisma.submissionAttempt.count({
    where: { manuscriptId: attempt.manuscriptId, status: { in: ["SUBMITTED", "REJECTED"] } },
  });
  const packagesGenerated = await prisma.submissionPackage.count({
    where: { attempt: { manuscriptId: attempt.manuscriptId } },
  });

  await prisma.manuscript.update({
    where: { id: attempt.manuscriptId },
    data: {
      velocityStats: JSON.stringify(
        computeVelocityStats({
          attemptCount,
          packagesGenerated,
          researcherActiveMinutes: 30 * attemptCount,
        })
      ),
      status: nextJournal ? "pipeline_active" : "rejected_exhausted",
    },
  });

  return NextResponse.json({ analysis, cascade, nextJournal });
}
