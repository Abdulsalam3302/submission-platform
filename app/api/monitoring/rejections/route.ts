import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getGmailOAuthStatus } from "@/lib/services/outreach";

/**
 * Rejection / decision monitoring stub.
 * When Gmail is connected, this would poll for journal decision emails.
 */
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const manuscriptId = searchParams.get("manuscriptId");

  const gmail = getGmailOAuthStatus();

  const submitted = manuscriptId
    ? await prisma.submissionAttempt.findMany({
        where: {
          manuscriptId,
          manuscript: { userId: session.user.id },
          status: { in: ["SUBMITTED", "REJECTED", "ACCEPTED"] },
        },
        include: { journal: true, rejection: true },
      })
    : [];

  return NextResponse.json({
    monitoring: {
      enabled: gmail.configured,
      status: gmail.configured ? "ready_stub" : "needs_gmail_oauth",
      message: gmail.configured
        ? "Gmail linked (stub). Decision emails would be polled every 6 hours."
        : gmail.message,
      authUrl: gmail.authUrl,
    },
    tracked: submitted.map((a) => ({
      attemptId: a.id,
      journal: a.journal.name,
      status: a.status,
      submittedAt: a.submittedAt,
      rejectionType: a.rejection?.type ?? null,
    })),
  });
}
