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
        <p className="text-sm font-medium text-primary">Medical research submission</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Upload once.<br />Submit until accepted.
        </h1>
        <p className="text-lg text-muted-foreground">
          AI prepares every journal package. A physician reviews medical compliance and submits on your behalf.
          No more reformatting after every rejection.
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
          { stat: "~90%", label: "less admin time per journal" },
          { stat: "48h", label: "to first submission" },
          { stat: "SRS", label: "quality gate before submit" },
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
            AI extracts metadata, verifies citations, scores readiness.
          </li>
          <li>
            <span className="font-medium text-foreground">2. Waterfall pipeline</span>
            <br />
            Tiered journals prepared in parallel; submit sequentially.
          </li>
          <li>
            <span className="font-medium text-foreground">3. Physician submits</span>
            <br />
            Medical QA, portal pre-fill, you approve the PDF proof.
          </li>
        </ol>
      </section>
    </div>
  );
}
