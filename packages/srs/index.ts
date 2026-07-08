export type SrsDimension =
  | "citationIntegrity"
  | "reportingGuidelines"
  | "metadataCompleteness"
  | "journalFormatting"
  | "ethicsDeclarations"
  | "journalFit"
  | "languageStructure"
  | "coverLetter";

export type SrsGate = "BLOCK" | "WARN" | "PASS" | "FAST_TRACK";

export interface SrsDimensionScore {
  dimension: SrsDimension;
  score: number;
  weight: number;
  issues: string[];
}

export interface SrsResult {
  score: number;
  gate: SrsGate;
  dimensions: SrsDimensionScore[];
  blockers: string[];
}

const WEIGHTS: Record<SrsDimension, number> = {
  citationIntegrity: 0.2,
  reportingGuidelines: 0.2,
  metadataCompleteness: 0.15,
  journalFormatting: 0.15,
  ethicsDeclarations: 0.1,
  journalFit: 0.1,
  languageStructure: 0.05,
  coverLetter: 0.05,
};

export interface ManuscriptForSrs {
  title?: string | null;
  abstract?: string | null;
  authors?: { name: string; affiliations?: string[] }[];
  references?: { doi?: string; verified?: boolean; retracted?: boolean }[];
  declarations?: {
    ethicsApproval?: string;
    consent?: string;
    trialRegistration?: string;
    conflicts?: string;
    dataAvailability?: string;
  };
  studyType?: string;
  consortComplete?: number;
  journalFitScore?: number;
  /** When true, formatting dimension scores high (package generated) */
  formatReady?: boolean;
  /** When true, cover letter dimension scores high */
  coverLetterReady?: boolean;
}

function gateFromScore(score: number, blockers: string[]): SrsGate {
  if (blockers.length > 0 || score < 60) return "BLOCK";
  if (score < 80) return "WARN";
  if (score >= 90) return "FAST_TRACK";
  return "PASS";
}

export function computeSrs(m: ManuscriptForSrs): SrsResult {
  const blockers: string[] = [];
  const dimensions: SrsDimensionScore[] = [];

  const refs = m.references ?? [];
  const verifiedCount = refs.filter((r) => r.verified).length;
  const retracted = refs.filter((r) => r.retracted);
  if (retracted.length) blockers.push("Retracted citation detected");

  const citationScore =
    refs.length === 0 ? 50 : Math.round((verifiedCount / Math.max(refs.length, 1)) * 100);
  if (refs.length > 0 && verifiedCount / refs.length < 0.8) {
    blockers.push("Citation verification below 80%");
  }
  dimensions.push({
    dimension: "citationIntegrity",
    score: citationScore,
    weight: WEIGHTS.citationIntegrity,
    issues: retracted.length ? ["Retracted references"] : [],
  });

  const consortPct = m.consortComplete ?? 0;
  dimensions.push({
    dimension: "reportingGuidelines",
    score: consortPct,
    weight: WEIGHTS.reportingGuidelines,
    issues: consortPct < 80 ? ["Reporting checklist incomplete"] : [],
  });

  const metaIssues: string[] = [];
  if (!m.title) metaIssues.push("Missing title");
  if (!m.abstract) metaIssues.push("Missing abstract");
  if (!m.authors?.length) metaIssues.push("Missing authors");
  const metaScore = Math.max(0, 100 - metaIssues.length * 25);
  dimensions.push({
    dimension: "metadataCompleteness",
    score: metaScore,
    weight: WEIGHTS.metadataCompleteness,
    issues: metaIssues,
  });

  const formatScore = m.formatReady ? 95 : 75;
  dimensions.push({
    dimension: "journalFormatting",
    score: formatScore,
    weight: WEIGHTS.journalFormatting,
    issues: m.formatReady ? [] : ["Pending journal-specific format pass"],
  });

  const decl = m.declarations ?? {};
  const ethIssues: string[] = [];
  // Systematic reviews often don't need IRB; RCTs and cohorts do
  const needsEthics = m.studyType === "RCT" || m.studyType === "COHORT" || m.studyType === "CASE_REPORT";
  if (needsEthics && !decl.ethicsApproval) ethIssues.push("Ethics approval not found");
  if (m.studyType === "RCT" && !decl.trialRegistration) {
    ethIssues.push("Trial registration missing for RCT");
    blockers.push("Trial registration required for RCT");
  }
  let ethScore = Math.max(0, 100 - ethIssues.length * 30);
  if (decl.consent) ethScore = Math.min(100, ethScore + 5);
  if (decl.conflicts) ethScore = Math.min(100, ethScore + 5);
  dimensions.push({
    dimension: "ethicsDeclarations",
    score: ethScore,
    weight: WEIGHTS.ethicsDeclarations,
    issues: ethIssues,
  });

  const fitScore = m.journalFitScore ?? 70;
  dimensions.push({
    dimension: "journalFit",
    score: fitScore,
    weight: WEIGHTS.journalFit,
    issues: fitScore < 65 ? ["Low journal fit score"] : [],
  });

  const absLen = m.abstract?.length ?? 0;
  const langScore = absLen > 200 ? 95 : absLen > 100 ? 85 : absLen > 40 ? 70 : 50;
  dimensions.push({
    dimension: "languageStructure",
    score: langScore,
    weight: WEIGHTS.languageStructure,
    issues: absLen < 80 ? ["Abstract too short"] : [],
  });

  const coverScore = m.coverLetterReady ? 95 : 70;
  dimensions.push({
    dimension: "coverLetter",
    score: coverScore,
    weight: WEIGHTS.coverLetter,
    issues: m.coverLetterReady ? [] : ["Cover letter generated at format stage"],
  });

  const score = Math.round(dimensions.reduce((sum, d) => sum + d.score * d.weight, 0));

  return {
    score,
    gate: gateFromScore(score, blockers),
    dimensions,
    blockers,
  };
}
