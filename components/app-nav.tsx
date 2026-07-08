"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function AppNav() {
  const { data: session } = useSession();
  const role = session?.user?.role;

  return (
    <header className="border-b bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="font-semibold tracking-tight text-primary">
          SubmitUntil
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          {session ? (
            <>
              <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
                Dashboard
              </Link>
              <Link href="/upload" className="text-muted-foreground hover:text-foreground">
                Upload
              </Link>
              <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
                Pricing
              </Link>
              {(role === "PHYSICIAN" || role === "ADMIN") && (
                <Link href="/physician" className="text-muted-foreground hover:text-foreground">
                  Physician queue
                </Link>
              )}
              <span className="hidden text-muted-foreground sm:inline">{session.user.email}</span>
              <Button variant="outline" size="sm" onClick={() => signOut({ callbackUrl: "/login" })}>
                Sign out
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button size="sm">Sign in</Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
