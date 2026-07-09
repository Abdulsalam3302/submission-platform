import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  draftEditorOutreachEmail,
  getGmailOAuthStatus,
  stubSendOutreachEmail,
} from "@/lib/services/outreach";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const attemptId = searchParams.get("attemptId");
  if (!attemptId) return NextResponse.json({ error: "attemptId required" }, { status: 400 });

  const attempt = await prisma.submissionAttempt.findUnique({
    where: { id: attemptId },
    include: {
      journal: true,
      manuscript: { include: { authors: { where: { isCorresponding: true }, take: 1 } } },
    },
  });
  if (!attempt || attempt.manuscript.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const extracted = attempt.manuscript.extractedJson
    ? JSON.parse(attempt.manuscript.extractedJson)
    : {};

  const draft = draftEditorOutreachEmail({
    journalName: attempt.journal.name,
    manuscriptTitle: attempt.manuscript.title ?? undefined,
    studyType: attempt.manuscript.studyType,
    abstract: extracted.abstract,
    authorName: attempt.manuscript.authors[0]?.name,
    editorEmail: undefined,
  });

  const gmail = getGmailOAuthStatus();

  return NextResponse.json({ draft, gmail });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const result = stubSendOutreachEmail({
    to: body.to,
    subject: body.subject,
    body: body.body,
  });

  return NextResponse.json(result);
}
