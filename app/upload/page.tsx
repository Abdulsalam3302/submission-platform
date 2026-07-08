"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [studyType, setStudyType] = useState("RCT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);

    const form = new FormData();
    form.append("file", file);
    form.append("studyType", studyType);

    const res = await fetch("/api/manuscripts/upload", { method: "POST", body: form });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Upload failed");
      if (data.manuscriptId) router.push(`/manuscripts/${data.manuscriptId}`);
      return;
    }

    router.push(`/manuscripts/${data.manuscriptId}`);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Upload manuscript</h1>
        <p className="text-muted-foreground">One upload — AI extracts metadata, verifies citations, scores readiness.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step 1 — Your files</CardTitle>
          <CardDescription>DOCX preferred. PDF and plain text supported.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Manuscript file</Label>
              <input
                type="file"
                accept=".docx,.pdf,.txt"
                className="block w-full text-sm"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="space-y-2">
              <Label>Study type</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={studyType}
                onChange={(e) => setStudyType(e.target.value)}
              >
                <option value="RCT">Randomized trial (RCT)</option>
                <option value="COHORT">Observational / cohort</option>
                <option value="SYSTEMATIC_REVIEW">Systematic review</option>
                <option value="CASE_REPORT">Case report</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={!file || loading} className="w-full">
              {loading ? "Extracting & scoring…" : "Upload & analyze"}
            </Button>
          </form>
          <form action="/api/demo/sample" method="POST">
            <Button type="submit" variant="outline" className="w-full">
              Or load sample RCT (instant demo)
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
