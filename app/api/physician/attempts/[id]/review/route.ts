import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["PHYSICIAN", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();

  await prisma.physicianReview.create({
    data: {
      attemptId: id,
      physicianId: session.user.id,
      checklistJson: JSON.stringify(body.checklist ?? []),
      parallelApproved: body.parallelApproved ?? false,
      approvedAt: body.approved ? new Date() : null,
    },
  });

  await prisma.submissionAttempt.update({
    where: { id },
    data: { status: "AWAITING_RESEARCHER_PROOF", physicianId: session.user.id },
  });

  return NextResponse.json({ ok: true });
}
