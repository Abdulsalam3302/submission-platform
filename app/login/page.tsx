"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export default function LoginPage() {
  const [email, setEmail] = useState("researcher@demo.com");

  return (
    <div className="mx-auto max-w-md pt-12">
      <Card>
        <CardHeader>
          <CardTitle>Sign in to SubmitUntil</CardTitle>
          <CardDescription>Open-source demo login — one researcher account is enough.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button
            className="w-full"
            onClick={() =>
              signIn("credentials", { email, role: "RESEARCHER", callbackUrl: "/dashboard" })
            }
          >
            Continue
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
