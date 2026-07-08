"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export default function LoginPage() {
  const [email, setEmail] = useState("researcher@demo.com");
  const [role, setRole] = useState("RESEARCHER");

  return (
    <div className="mx-auto max-w-md pt-12">
      <Card>
        <CardHeader>
          <CardTitle>Sign in to SubmitUntil</CardTitle>
          <CardDescription>
            Demo login — use researcher or physician role to explore the platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <select
              id="role"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="RESEARCHER">Researcher</option>
              <option value="PHYSICIAN">Physician</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <Button
            className="w-full"
            onClick={() => signIn("credentials", { email, role, callbackUrl: "/dashboard" })}
          >
            Continue
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
