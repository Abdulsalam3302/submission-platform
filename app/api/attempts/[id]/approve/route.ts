import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * User approves package proof — required before portal pre-fill / final submit.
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
    include: { manuscript: true },
  });
  if (!attempt || attempt.manuscript.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!["AWAITING_RESEARCHER_PROOF", "DRAFT", "AI_FORMATTING"].includes(attempt.status)) {
    return NextResponse.json(
      { error: `Cannot approve from status ${attempt.status}` },
      { status: 400 }
    );
  }

  // Record self-review as approval gate (replaces physician review)
  await prisma.physicianReview.create({
    data: {
      attemptId: id,
      physicianId: session.user.id,
      checklistJson: JSON.stringify({
        approvedBy: "author",
        parallelPrepAcknowledged: true,
        exclusivityAcknowledged: true,
        zeroAiConfirmed: true,
        plagiarismConfirmed: true,
      }),
      parallelApproved: true,
      notes: "Author approved submission package",
      approvedAt: new Date(),
    },
  });

  await prisma.submissionAttempt.update({
    where: { id },
    data: { status: "PHYSICIAN_APPROVED" },
  });

  await prisma.auditLog.create({
    data: {
      entityType: "SubmissionAttempt",
      entityId: id,
      action: "author_approved_package",
      actorId: session.user.id,
    },
  });

  return NextResponse.json({ ok: true, status: "PHYSICIAN_APPROVED" });
}
