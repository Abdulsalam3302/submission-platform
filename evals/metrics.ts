/**
 * Platform Metrics Definition
 * All product quality is measured against these targets.
 * Eval loop must improve each metric over 5 cycles.
 */

export type MetricId =
  | "extraction_title_accuracy"
  | "extraction_author_recall"
  | "extraction_abstract_presence"
  | "extraction_doi_recall"
  | "extraction_study_type"
  | "extraction_trial_reg"
  | "extraction_ethics"
  | "srs_gate_correctness"
  | "srs_score_calibration"
  | "rejection_dna_accuracy"
  | "waterfall_tier_coverage"
  | "integrity_critical_pass"
  | "pipeline_sequential_safety"
  | "end_to_end_demo";

export interface MetricDef {
  id: MetricId;
  name: string;
  description: string;
  target: number; // 0-1
  weight: number;
}

export const METRICS: MetricDef[] = [
  {
    id: "extraction_title_accuracy",
    name: "Title extraction accuracy",
    description: "Extracted title matches expected (normalized)",
    target: 0.95,
    weight: 1.2,
  },
  {
    id: "extraction_author_recall",
    name: "Author recall",
    description: "Fraction of expected authors found",
    target: 0.9,
    weight: 1.0,
  },
  {
    id: "extraction_abstract_presence",
    name: "Abstract extraction",
    description: "Abstract present and >= 80 chars",
    target: 1.0,
    weight: 1.2,
  },
  {
    id: "extraction_doi_recall",
    name: "DOI recall from references",
    description: "Fraction of expected DOIs extracted",
    target: 0.9,
    weight: 1.0,
  },
  {
    id: "extraction_study_type",
    name: "Study type classification",
    description: "RCT/cohort/review/case correctly detected",
    target: 0.95,
    weight: 1.1,
  },
  {
    id: "extraction_trial_reg",
    name: "Trial registration detection",
    description: "NCT/ISRCTN found when present",
    target: 1.0,
    weight: 1.3,
  },
  {
    id: "extraction_ethics",
    name: "Ethics statement detection",
    description: "IRB/ethics language detected when present",
    target: 0.95,
    weight: 1.2,
  },
  {
    id: "srs_gate_correctness",
    name: "SRS gate correctness",
    description: "BLOCK/WARN/PASS/FAST_TRACK matches expected",
    target: 0.95,
    weight: 1.4,
  },
  {
    id: "srs_score_calibration",
    name: "SRS score calibration",
    description: "Score within ±10 of expected band midpoint",
    target: 0.9,
    weight: 1.0,
  },
  {
    id: "rejection_dna_accuracy",
    name: "Rejection DNA accuracy",
    description: "Correct rejection type classification",
    target: 0.95,
    weight: 1.3,
  },
  {
    id: "waterfall_tier_coverage",
    name: "Waterfall tier coverage",
    description: "Pipeline includes T1–T4 when enough journals",
    target: 1.0,
    weight: 0.8,
  },
  {
    id: "integrity_critical_pass",
    name: "Integrity critical checks",
    description: "Citation + ethics critical checks behave correctly",
    target: 1.0,
    weight: 1.2,
  },
  {
    id: "pipeline_sequential_safety",
    name: "Sequential pipeline safety",
    description: "Only one active approval/final-submit attempt at a time",
    target: 1.0,
    weight: 1.5,
  },
  {
    id: "end_to_end_demo",
    name: "End-to-end demo path",
    description: "Sample manuscript processes without error",
    target: 1.0,
    weight: 1.5,
  },
];

export const CYCLE_TARGETS = [
  { cycle: 1, overall: 0.7 },
  { cycle: 2, overall: 0.8 },
  { cycle: 3, overall: 0.88 },
  { cycle: 4, overall: 0.93 },
  { cycle: 5, overall: 0.96 },
];
