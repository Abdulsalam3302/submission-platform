import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeVelocityStats } from "@packages/velocity";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["PHYSICIAN", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { confirmationId } = await request.json();

  await prisma.submissionConfirmation.create({
    data: {
      attemptId: id,
      confirmationId,
    },
  });

  await prisma.submissionAttempt.update({
    where: { id },
    data: {
      status: "SUBMITTED",
      confirmationId,
      submittedAt: new Date(),
    },
  });

  const manuscriptId = (await prisma.submissionAttempt.findUnique({ where: { id } }))?.manuscriptId;
  if (manuscriptId) {
    const submitted = await prisma.submissionAttempt.count({
      where: { manuscriptId, status: { in: ["SUBMITTED", "ACCEPTED"] } },
    });
    const packages = await prisma.submissionPackage.count({
      where: { attempt: { manuscriptId } },
    });
    await prisma.manuscript.update({
      where: { id: manuscriptId },
      data: {
        velocityStats: JSON.stringify(
          computeVelocityStats({
            attemptCount: submitted,
            packagesGenerated: packages,
            researcherActiveMinutes: 25 * submitted,
          })
        ),
      },
    });
  }

  return NextResponse.json({ ok: true });
}
