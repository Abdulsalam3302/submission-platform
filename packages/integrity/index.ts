export interface IntegrityCheck {
  id: string;
  label: string;
  passed: boolean;
  detail?: string;
}

export function runIntegrityPreFlight(input: {
  referencesVerified: boolean;
  retractedCount: number;
  ethicsPresent: boolean;
  trialRegPresent: boolean;
  aiDisclosurePresent: boolean;
  journalFitScore: number;
  abstractMatchesClaims: boolean;
}): { passed: boolean; checks: IntegrityCheck[] } {
  const checks: IntegrityCheck[] = [
    {
      id: "citation_hygiene",
      label: "Citation hygiene",
      passed: input.referencesVerified && input.retractedCount === 0,
      detail: input.retractedCount ? "Retracted citation found" : undefined,
    },
    {
      id: "ethics_complete",
      label: "Ethics & declarations",
      passed: input.ethicsPresent,
    },
    {
      id: "trial_registration",
      label: "Trial registration",
      passed: input.trialRegPresent,
      detail: "Required for RCT submissions",
    },
    {
      id: "ai_disclosure",
      label: "AI-use disclosure",
      passed: input.aiDisclosurePresent,
      detail: "Declare if AI assisted writing",
    },
    {
      id: "journal_fit",
      label: "Journal fit obvious",
      passed: input.journalFitScore >= 65,
    },
    {
      id: "claim_evidence",
      label: "Claim-to-evidence calibration",
      passed: input.abstractMatchesClaims,
    },
  ];

  const critical = ["citation_hygiene", "ethics_complete"];
  const passed = checks.filter((c) => critical.includes(c.id)).every((c) => c.passed);

  return { passed, checks };
}
