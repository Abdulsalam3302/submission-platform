import { JOURNAL_REGISTRY, getJournalById } from "@packages/publishers";

export function draftEditorOutreachEmail(input: {
  journalName: string;
  manuscriptTitle?: string;
  studyType?: string;
  abstract?: string;
  authorName?: string;
  editorEmail?: string;
}): { to: string; subject: string; body: string } {
  const journal =
    JOURNAL_REGISTRY.find((j) => j.name === input.journalName) ||
    getJournalById(input.journalName);

  const to = input.editorEmail ?? journal?.editorEmail ?? "editor@journal.example";
  const author = input.authorName ?? "Corresponding Author";
  const title = input.manuscriptTitle ?? "our manuscript";

  return {
    to,
    subject: `Presubmission inquiry — ${title}`,
    body: `Dear Editor,

I am writing to inquire whether our manuscript would be a suitable fit for ${input.journalName}.

Title: ${title}
Study type: ${(input.studyType ?? "OTHER").replace(/_/g, " ")}

Brief summary:
${(input.abstract ?? "").slice(0, 500) || "[Abstract summary]"}

We have prepared a full submission package (cover letter, EQUATOR checklist, and format files) and would welcome guidance on scope fit before formal submission.

Thank you for your time.

Sincerely,
${author}
`,
  };
}

/** Gmail OAuth stub — returns auth URL when env is configured */
export function getGmailOAuthStatus(): {
  configured: boolean;
  authUrl: string | null;
  message: string;
} {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const redirectUri =
    process.env.GMAIL_REDIRECT_URI ??
    `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/api/integrations/gmail/callback`;

  if (!clientId) {
    return {
      configured: false,
      authUrl: null,
      message:
        "Gmail OAuth not configured. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and GMAIL_REDIRECT_URI (see .env.example).",
    };
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly",
    access_type: "offline",
    prompt: "consent",
  });

  return {
    configured: true,
    authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    message: "Gmail OAuth ready — connect to send outreach drafts.",
  };
}

export function stubSendOutreachEmail(_draft: {
  to: string;
  subject: string;
  body: string;
}): { sent: boolean; mode: "stub"; note: string } {
  return {
    sent: false,
    mode: "stub",
    note: "Email not sent. Connect Gmail OAuth or copy the draft manually. Rejection monitoring will poll once Gmail is linked.",
  };
}
