/**
 * EQUATOR Network reporting guidelines + ICMJE / COPE compliance.
 * Maps study types to required checklists and submission declarations.
 */

export type EquatorGuideline =
  | "CONSORT"
  | "STROBE"
  | "PRISMA"
  | "CARE"
  | "STARD"
  | "SPIRIT"
  | "ARRIVE"
  | "SQUIRE"
  | "TRIPOD"
  | "CHEERS";

export interface GuidelineItem {
  id: string;
  label: string;
  required: boolean;
}

export interface ComplianceResult {
  studyType: string;
  guideline: EquatorGuideline | null;
  guidelineUrl: string | null;
  items: { id: string; label: string; present: boolean; required: boolean }[];
  score: number; // 0-100
  icmje: { id: string; label: string; present: boolean }[];
  cope: { id: string; label: string; present: boolean }[];
  blockers: string[];
  passed: boolean;
}

const EQUATOR_MAP: Record<
  string,
  { guideline: EquatorGuideline; url: string; items: GuidelineItem[] }
> = {
  RCT: {
    guideline: "CONSORT",
    url: "https://www.equator-network.org/reporting-guidelines/consort/",
    items: [
      { id: "title_rct", label: "Title identifies as randomized", required: true },
      { id: "trial_reg", label: "Trial registration number", required: true },
      { id: "randomization", label: "Randomization method described", required: true },
      { id: "blinding", label: "Blinding described", required: true },
      { id: "primary_outcome", label: "Primary outcome pre-specified", required: true },
      { id: "sample_size", label: "Sample size / power calculation", required: true },
      { id: "flow", label: "CONSORT flow / participant flow", required: true },
      { id: "itt", label: "Intention-to-treat or analysis set", required: false },
      { id: "harms", label: "Harms / adverse events reported", required: false },
    ],
  },
  COHORT: {
    guideline: "STROBE",
    url: "https://www.equator-network.org/reporting-guidelines/strobe/",
    items: [
      { id: "design", label: "Study design stated (cohort/case-control/cross-sectional)", required: true },
      { id: "setting", label: "Setting and dates described", required: true },
      { id: "participants", label: "Eligibility criteria", required: true },
      { id: "variables", label: "Outcomes and exposures defined", required: true },
      { id: "bias", label: "Bias / confounding addressed", required: false },
      { id: "followup", label: "Follow-up described", required: true },
      { id: "stats", label: "Statistical methods described", required: true },
    ],
  },
  SYSTEMATIC_REVIEW: {
    guideline: "PRISMA",
    url: "https://www.equator-network.org/reporting-guidelines/prisma/",
    items: [
      { id: "prisma", label: "PRISMA mentioned / checklist", required: true },
      { id: "protocol", label: "Protocol / registration (PROSPERO)", required: false },
      { id: "search", label: "Search strategy described", required: true },
      { id: "inclusion", label: "Inclusion/exclusion criteria", required: true },
      { id: "screening", label: "Study selection process", required: true },
      { id: "synthesis", label: "Data synthesis / meta-analysis methods", required: true },
    ],
  },
  CASE_REPORT: {
    guideline: "CARE",
    url: "https://www.equator-network.org/reporting-guidelines/care/",
    items: [
      { id: "care", label: "CARE guideline referenced", required: false },
      { id: "consent", label: "Patient consent stated", required: true },
      { id: "timeline", label: "Timeline of care", required: true },
      { id: "diagnosis", label: "Diagnostic assessment", required: true },
      { id: "intervention", label: "Therapeutic intervention", required: true },
      { id: "outcome", label: "Outcomes and follow-up", required: true },
    ],
  },
  DIAGNOSTIC: {
    guideline: "STARD",
    url: "https://www.equator-network.org/reporting-guidelines/stard/",
    items: [
      { id: "stard", label: "STARD referenced", required: false },
      { id: "index_test", label: "Index test described", required: true },
      { id: "reference", label: "Reference standard described", required: true },
      { id: "participants", label: "Participant selection", required: true },
      { id: "accuracy", label: "Accuracy measures reported", required: true },
    ],
  },
};

const ICMJE_CHECKS: { id: string; label: string; pattern: RegExp }[] = [
  { id: "authorship", label: "Authorship / contributions", pattern: /author|contribut|CRediT/i },
  { id: "coi", label: "Conflicts of interest", pattern: /conflict|competing interest/i },
  { id: "funding", label: "Funding statement", pattern: /funding|supported by|grant/i },
  { id: "data", label: "Data availability", pattern: /data availability|data sharing|supplementary/i },
  { id: "ethics", label: "Ethics / IRB", pattern: /ethics|IRB|institutional review/i },
  { id: "consent", label: "Informed consent", pattern: /informed consent/i },
];

const COPE_CHECKS: { id: string; label: string; pattern: RegExp }[] = [
  {
    id: "originality",
    label: "Originality / not under consideration elsewhere (declared at submit)",
    pattern: /original|not under consideration|exclusive/i,
  },
  { id: "plagiarism_ready", label: "References present for plagiarism screening", pattern: /doi:|references/i },
  { id: "ai_disclosure", label: "AI use disclosure (if any)", pattern: /artificial intelligence|ChatGPT|AI[- ]assisted|large language model/i },
];

const ITEM_PATTERNS: Record<string, RegExp> = {
  title_rct: /randomi[sz]ed/i,
  trial_reg: /NCT\d{8}|ISRCTN\d+|ClinicalTrials\.gov/i,
  randomization: /randomi[sz]/i,
  blinding: /blind|mask/i,
  primary_outcome: /primary outcome/i,
  sample_size: /sample size|power/i,
  flow: /CONSORT|flow diagram|participant flow/i,
  itt: /intention.to.treat|per.protocol/i,
  harms: /adverse|harm|safety/i,
  design: /cohort|case-control|cross-sectional|observational/i,
  setting: /setting|hospital|clinic|between \d{4}|from \d{4}/i,
  participants: /eligib|inclusion|exclusion|participants/i,
  variables: /outcome|exposure|variable/i,
  bias: /bias|confound/i,
  followup: /follow-?up/i,
  stats: /statistical|regression|hazard|odds ratio/i,
  prisma: /PRISMA/i,
  protocol: /PROSPERO|protocol registr/i,
  search: /search(ed)?|PubMed|Embase|Cochrane/i,
  inclusion: /inclusion|exclusion/i,
  screening: /screen(ed|ing)|select(ed|ion)/i,
  synthesis: /meta-analysis|pooled|synthesis/i,
  care: /CARE/i,
  consent: /informed consent|patient consent/i,
  timeline: /timeline|course|presentation/i,
  diagnosis: /diagnos/i,
  intervention: /treat(ment|ed)|interven/i,
  outcome: /outcome|follow-?up|recover/i,
  stard: /STARD/i,
  index_test: /index test|diagnostic test/i,
  reference: /reference standard|gold standard/i,
  accuracy: /sensitivity|specificity|AUC|accuracy/i,
};

export function runEquatorCompliance(
  studyType: string,
  text: string
): ComplianceResult {
  const map = EQUATOR_MAP[studyType];
  const blockers: string[] = [];

  const items =
    map?.items.map((item) => {
      const pattern = ITEM_PATTERNS[item.id];
      const present = pattern ? pattern.test(text) : false;
      if (item.required && !present) blockers.push(`Missing: ${item.label}`);
      return { ...item, present };
    }) ?? [];

  const required = items.filter((i) => i.required);
  const score = required.length
    ? Math.round((required.filter((i) => i.present).length / required.length) * 100)
    : 85;

  const icmje = ICMJE_CHECKS.map((c) => ({
    id: c.id,
    label: c.label,
    present: c.pattern.test(text),
  }));

  const cope = COPE_CHECKS.map((c) => ({
    id: c.id,
    label: c.label,
    present: c.id === "ai_disclosure" ? true : c.pattern.test(text), // AI disclosure optional unless AI used
  }));

  // AI disclosure: if AI language found, require explicit disclosure flag
  const aiMentioned = /ChatGPT|GPT-4|Claude|AI[- ]assisted|large language model/i.test(text);
  if (aiMentioned && !/AI (use )?disclosure|we (did not )?use AI|artificial intelligence was/i.test(text)) {
    blockers.push("AI assistance detected — add AI-use disclosure (COPE/ICMJE)");
  }

  if (studyType === "RCT" && !/NCT\d{8}|ISRCTN/i.test(text)) {
    blockers.push("RCT requires trial registration (ICMJE)");
  }

  return {
    studyType,
    guideline: map?.guideline ?? null,
    guidelineUrl: map?.url ?? null,
    items,
    score,
    icmje,
    cope,
    blockers,
    passed: blockers.length === 0 && score >= 70,
  };
}

export function equatorGuidelineForStudyType(studyType: string): EquatorGuideline | null {
  return EQUATOR_MAP[studyType]?.guideline ?? null;
}
