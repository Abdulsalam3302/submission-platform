import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const plans = [
  {
    name: "AI Self-Serve",
    price: "$59",
    unit: "per journal",
    features: ["AI formatting", "SRS score", "Cover letter", "You submit"],
  },
  {
    name: "Physician Submit",
    price: "$109",
    unit: "per journal",
    featured: true,
    features: ["Everything in AI", "Physician medical QA", "Portal submission", "48h turnaround"],
  },
  {
    name: "Pipeline",
    price: "$379",
    unit: "until accepted",
    features: ["Up to 5 journals", "Rejection resubmit included", "Waterfall strategy", "Velocity tracking"],
  },
];

export default function PricingPage() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Pricing</h1>
        <p className="text-muted-foreground">Outcome-aligned plans — pay for submission success, not busywork.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.name} className={plan.featured ? "border-primary shadow-md" : ""}>
            <CardHeader>
              {plan.featured && <Badge className="w-fit">Recommended</Badge>}
              <CardTitle>{plan.name}</CardTitle>
              <CardDescription>
                <span className="text-2xl font-bold text-foreground">{plan.price}</span> {plan.unit}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm">
                {plan.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              <Button className="w-full" variant={plan.featured ? "default" : "outline"} disabled>
                Stripe checkout — Phase 4
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
