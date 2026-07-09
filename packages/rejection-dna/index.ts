export type RejectionType =
  | "SCOPE_MISMATCH"
  | "SIGNIFICANCE"
  | "METHODOLOGY"
  | "FORMATTING"
  | "ETHICS"
  | "POST_REVIEW"
  | "UNKNOWN";

export interface RejectionAnalysis {
  type: RejectionType;
  confidence: number;
  summary: string;
  nextAction: string;
  cascadeSuggested: boolean;
  blockResubmit: boolean;
}

type PatternRule = {
  type: RejectionType;
  patterns: RegExp[];
  weight: number;
  next: string;
  cascade?: boolean;
  block?: boolean;
};

const RULES: PatternRule[] = [
  {
    type: "SCOPE_MISMATCH",
    patterns: [
      /better suited/i,
      /outside (?:the )?aims/i,
      /not suitable for (?:our|this) (?:journal|readership)/i,
      /scope (?:mismatch|does not fit)/i,
      /readership/i,
      /specialty .+ journal/i,
    ],
    weight: 3,
    next: "Submit to next journal in pipeline or use publisher cascade transfer",
    cascade: true,
  },
  {
    type: "METHODOLOGY",
    patterns: [
      /underpowered/i,
      /weak (?:study )?design/i,
      /methodolog(?:y|ical) (?:concern|flaw|issue|weakness)/i,
      /statistical analysis is inadequate/i,
      /sample size (?:is )?(?:inadequate|insufficient|too small)/i,
    ],
    weight: 3,
    next: "Revise manuscript before next submission",
    block: true,
  },
  {
    type: "FORMATTING",
    patterns: [
      /reference style/i,
      /word limit/i,
      /CONSORT checklist/i,
      /incomplete submission/i,
      /formatting (?:issue|error|requirement)/i,
      /please correct the/i,
    ],
    weight: 2.5,
    next: "Auto-fix package and resubmit to same or next journal",
  },
  {
    type: "SIGNIFICANCE",
    patterns: [
      /novelty/i,
      /not sufficient (?:for|novelty|significance)/i,
      /limited interest/i,
      /priority at this time/i,
      /significance of the findings/i,
    ],
    weight: 2.5,
    next: "Move down waterfall tier; consider revising framing",
  },
  {
    type: "ETHICS",
    patterns: [
      /without ethics approval/i,
      /ethics approval documentation/i,
      /trial registration declaration/i,
      /IRB (?:approval|documentation) (?:missing|required)/i,
      /cannot proceed without ethics/i,
    ],
    weight: 3,
    next: "Fix declarations and resubmit",
  },
  {
    type: "POST_REVIEW",
    patterns: [
      /after peer review/i,
      /reviewers? raised/i,
      /major revision/i,
      /peer review[, ].{0,40}reject/i,
      /reviewer comments/i,
    ],
    weight: 3,
    next: "Address reviewer comments in revision workspace",
    block: true,
  },
];

export function classifyRejection(letterText: string): RejectionAnalysis {
  const scores = new Map<RejectionType, number>();

  for (const rule of RULES) {
    let hits = 0;
    for (const p of rule.patterns) {
      if (p.test(letterText)) hits += 1;
    }
    if (hits > 0) {
      scores.set(rule.type, (scores.get(rule.type) ?? 0) + hits * rule.weight);
    }
  }

  if (scores.size === 0) {
    return {
      type: "UNKNOWN",
      confidence: 0.5,
      summary: "Rejection reason unclear — review the letter and choose next journal",
      nextAction: "Physician selects next journal from pipeline",
      cascadeSuggested: false,
      blockResubmit: false,
    };
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const [type, score] = ranked[0];
  const rule = RULES.find((r) => r.type === type)!;
  const maxPossible = rule.patterns.length * rule.weight;
  const confidence = Math.min(0.98, 0.55 + (score / maxPossible) * 0.4);

  return {
    type,
    confidence: Math.round(confidence * 100) / 100,
    summary: plainSummary(type, letterText),
    nextAction: rule.next,
    cascadeSuggested: rule.cascade ?? false,
    blockResubmit: rule.block ?? false,
  };
}

function plainSummary(type: RejectionType, text: string): string {
  const first = text.split(/\n/).find((l) => l.length > 40)?.slice(0, 200);
  const map: Record<RejectionType, string> = {
    SCOPE_MISMATCH: "Editor felt the paper fits a different journal scope",
    SIGNIFICANCE: "Paper may not meet novelty/significance bar for this journal",
    METHODOLOGY: "Methodological concerns raised — revision recommended",
    FORMATTING: "Technical or formatting issues — often quick to fix",
    ETHICS: "Ethics or declaration gaps detected",
    POST_REVIEW: "Rejected after peer review — address reviewer comments",
    UNKNOWN: first ?? "See full letter",
  };
  return map[type];
}
