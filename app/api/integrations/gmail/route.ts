import { NextResponse } from "next/server";
import { getGmailOAuthStatus } from "@/lib/services/outreach";

/** Gmail OAuth start — redirects when configured; otherwise returns setup instructions. */
export async function GET() {
  const gmail = getGmailOAuthStatus();
  if (gmail.authUrl) {
    return NextResponse.redirect(gmail.authUrl);
  }
  return NextResponse.json({
    configured: false,
    message: gmail.message,
    docs: "Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REDIRECT_URI in .env",
  });
}
