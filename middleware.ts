import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const publicPaths = ["/", "/login", "/api/auth"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Exact home or public prefixes
  if (pathname === "/" || publicPaths.some((p) => p !== "/" && pathname.startsWith(p))) {
    return NextResponse.next();
  }

  if (
    pathname.startsWith("/api/internal") &&
    request.headers.get("x-agent-secret") === process.env.AGENT_WEBHOOK_SECRET
  ) {
    return NextResponse.next();
  }

  // Legacy physician routes removed — single researcher role
  if (pathname.startsWith("/physician")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

  if (!token && !pathname.startsWith("/api")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
