import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const labels: Record<string, string> = {
  citationIntegrity: "Citations",
  reportingGuidelines: "Reporting",
  metadataCompleteness: "Metadata",
  journalFormatting: "Formatting",
  ethicsDeclarations: "Ethics",
  journalFit: "Journal fit",
  languageStructure: "Language",
  coverLetter: "Cover letter",
};

export function SrsBreakdown({
  dimensions,
}: {
  dimensions: { dimension: string; score: number; issues: string[] }[];
}) {
  if (!dimensions.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Readiness breakdown</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {dimensions.map((d) => (
          <div key={d.dimension} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{labels[d.dimension] ?? d.dimension}</span>
              <span className="text-muted-foreground">{d.score}%</span>
            </div>
            <Progress value={d.score} className="h-1.5" />
            {d.issues.length > 0 && (
              <p className="text-xs text-amber-600">{d.issues.join("; ")}</p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
