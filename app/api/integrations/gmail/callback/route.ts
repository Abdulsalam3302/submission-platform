import { NextResponse } from "next/server";

/** Gmail OAuth callback stub — exchange code for tokens in production. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.json({ ok: false, error });
  }

  if (!code) {
    return NextResponse.json({
      ok: false,
      message: "No authorization code. Start from /api/integrations/gmail",
    });
  }

  // Stub: do not exchange tokens without client secret handling
  return NextResponse.json({
    ok: true,
    mode: "stub",
    message:
      "Received OAuth code. Token exchange not implemented in open-source stub — store refresh token securely in production.",
    hasCode: true,
  });
}
