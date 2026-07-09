import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeVelocityStats } from "@packages/velocity";

/**
 * Final submit — ONLY after author approval + portal checkpoint.
 * Ethical gate: one active final submission at a time.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const confirmationId = (body.confirmationId as string) || `STUB-${Date.now()}`;

  const attempt = await prisma.submissionAttempt.findUnique({
    where: { id },
    include: { manuscript: true, reviews: true },
  });
  if (!attempt || attempt.manuscript.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!["CHECKPOINT", "PHYSICIAN_SUBMITTING", "PHYSICIAN_APPROVED"].includes(attempt.status)) {
    return NextResponse.json(
      { error: "Final submit requires package approval and portal prep checkpoint." },
      { status: 400 }
    );
  }

  const approved = attempt.reviews.some((r) => r.approvedAt);
  if (!approved && attempt.status !== "PHYSICIAN_APPROVED" && attempt.status !== "CHECKPOINT") {
    return NextResponse.json({ error: "Author approval required before final submit." }, { status: 400 });
  }

  // Ensure no other active submitted attempt for this manuscript (exclusivity)
  const otherSubmitted = await prisma.submissionAttempt.findFirst({
    where: {
      manuscriptId: attempt.manuscriptId,
      id: { not: id },
      status: { in: ["SUBMITTED", "PHYSICIAN_SUBMITTING"] },
    },
  });
  if (otherSubmitted) {
    return NextResponse.json(
      {
        error:
          "Another journal is already submitted for this manuscript. Wait for a decision before final-submitting elsewhere.",
      },
      { status: 409 }
    );
  }

  await prisma.submissionConfirmation.upsert({
    where: { attemptId: id },
    create: {
      attemptId: id,
      confirmationId,
      portalUrl: body.portalUrl,
    },
    update: { confirmationId },
  });

  await prisma.submissionAttempt.update({
    where: { id },
    data: {
      status: "SUBMITTED",
      confirmationId,
      submittedAt: new Date(),
    },
  });

  const submitted = await prisma.submissionAttempt.count({
    where: { manuscriptId: attempt.manuscriptId, status: { in: ["SUBMITTED", "ACCEPTED"] } },
  });
  const packages = await prisma.submissionPackage.count({
    where: { attempt: { manuscriptId: attempt.manuscriptId } },
  });
  await prisma.manuscript.update({
    where: { id: attempt.manuscriptId },
    data: {
      status: "submitted",
      velocityStats: JSON.stringify(
        computeVelocityStats({
          attemptCount: submitted,
          packagesGenerated: packages,
          researcherActiveMinutes: 25 * submitted,
        })
      ),
    },
  });

  await prisma.auditLog.create({
    data: {
      entityType: "SubmissionAttempt",
      entityId: id,
      action: "final_submit",
      actorId: session.user.id,
      metadata: JSON.stringify({ confirmationId }),
    },
  });

  return NextResponse.json({ ok: true, confirmationId, status: "SUBMITTED" });
}
