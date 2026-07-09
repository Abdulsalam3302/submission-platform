import Link from "next/link";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function HomePage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="space-y-16 py-8">
      <section className="mx-auto max-w-2xl text-center space-y-6">
        <p className="text-sm font-medium text-primary">Open-source manuscript submission</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Upload once.<br />Packages ready.
        </h1>
        <p className="text-lg text-muted-foreground">
          Auto-detect study type, build an MDPI/Springer-focused pipeline, download compliance packages,
          and approve before any final portal submit.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/login">
            <Button size="lg">Get started</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              Try demo
            </Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { stat: "1 upload", label: "auto study type + SRS" },
          { stat: "4 pubs", label: "MDPI · Springer · Wiley · Medknow" },
          { stat: "Approve", label: "gate before final submit" },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl font-bold text-primary">{item.stat}</p>
              <p className="text-sm text-muted-foreground">{item.label}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="rounded-xl border bg-card p-8">
        <h2 className="text-lg font-semibold">How it works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3 text-sm text-muted-foreground">
          <li>
            <span className="font-medium text-foreground">1. Upload once</span>
            <br />
            AI extracts metadata, detects study type, verifies citations, scores readiness.
          </li>
          <li>
            <span className="font-medium text-foreground">2. Auto pipeline</span>
            <br />
            Parallel packages for target journals (cover letter, EQUATOR, guidelines).
          </li>
          <li>
            <span className="font-medium text-foreground">3. You approve</span>
            <br />
            Download files, approve, run portal pre-fill, then final submit.
          </li>
        </ol>
      </section>
    </div>
  );
}
