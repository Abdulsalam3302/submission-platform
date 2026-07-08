/**
 * Eval fixtures for 5-cycle improvement loop.
 * Each fixture has expected ground truth for extraction, SRS, rejection DNA.
 */

export const EXTRACTION_FIXTURES = [
  {
    id: "rct-cardiac",
    text: `Cardiac Outcomes in Type 2 Diabetes: A Randomized Controlled Trial

Authors: Dr. Sarah Ahmed, MD, PhD; Dr. James Chen, MD

Abstract

Background: Type 2 diabetes mellitus increases cardiovascular morbidity. We evaluated a novel intervention on cardiac outcomes.

Methods: We conducted a randomized, double-blind, placebo-controlled trial registered at ClinicalTrials.gov (NCT01234567). Five hundred adults with type 2 diabetes were enrolled. Ethics approval was obtained from the University Medical Center institutional review board. All participants provided written informed consent. Randomization was computer-generated. The primary outcome was major adverse cardiac events at 12 months. Sample size was powered for 80% power.

Results: The intervention group showed a significant reduction. Intention-to-treat analysis confirmed findings. CONSORT flow diagram is provided.

Conclusions: This intervention reduces cardiac events in patients with type 2 diabetes.

Keywords: diabetes, cardiovascular, randomized controlled trial

Introduction
Type 2 diabetes remains a leading cause of cardiovascular disease.

Methods
Study design followed CONSORT guidelines.

Results
Primary outcomes reported.

Discussion
Findings extend prior data.

References
1. LeBlanc AG et al. Scientific sinkhole. PLOS ONE. 2019. doi:10.1371/journal.pone.0223116
2. Smith J. Cardiac outcomes. Nature. 2020. doi:10.1038/s41586-020-1234-5

Data availability: De-identified data available on reasonable request.
Conflicts of interest: None declared.
Funding: NIH grant R01-DK999999.`,
    expected: {
      titleIncludes: "Cardiac Outcomes",
      authorsMin: 2,
      authorNames: ["Sarah Ahmed", "James Chen"],
      abstractMinLen: 80,
      dois: ["10.1371/journal.pone.0223116", "10.1038/s41586-020-1234-5"],
      studyType: "RCT",
      hasTrialReg: true,
      hasEthics: true,
    },
  },
  {
    id: "cohort-stroke",
    text: `Long-term Stroke Risk After Transient Ischemic Attack: A Prospective Cohort Study

Maria Lopez, MD; Ahmed Hassan, PhD

Abstract
We conducted a prospective observational cohort study of 1,200 patients with TIA. Ethics committee approval was granted. Informed consent was obtained. STROBE guidelines were followed.

Introduction
Stroke risk after TIA remains uncertain.

Methods
Observational cohort design with 5-year follow-up.

Results
Incidence of stroke was 12%.

Discussion
Findings support intensified secondary prevention.

References
1. Doe A. Stroke epidemiology. Lancet. 2021. doi:10.1016/S0140-6736(21)00001-1`,
    expected: {
      titleIncludes: "Stroke Risk",
      authorsMin: 2,
      authorNames: ["Maria Lopez", "Ahmed Hassan"],
      abstractMinLen: 40,
      dois: ["10.1016/S0140-6736(21)00001-1"],
      studyType: "COHORT",
      hasTrialReg: false,
      hasEthics: true,
    },
  },
  {
    id: "prisma-review",
    text: `GLP-1 Agonists and Heart Failure: A Systematic Review and Meta-Analysis

Priya Patel, MD; Ken Watanabe, MD, PhD

Abstract
This systematic review and meta-analysis followed PRISMA guidelines. We searched PubMed and Cochrane for randomized trials of GLP-1 agonists.

Introduction
Heart failure outcomes with GLP-1 agents are debated.

Methods
PRISMA-compliant systematic review.

Results
Twelve trials met inclusion criteria.

Discussion
GLP-1 agonists reduce HF hospitalization.

References
1. Brown K. GLP-1 review. BMJ. 2022. doi:10.1136/bmj.o1234`,
    expected: {
      titleIncludes: "Systematic Review",
      authorsMin: 2,
      authorNames: ["Priya Patel", "Ken Watanabe"],
      abstractMinLen: 40,
      dois: ["10.1136/bmj.o1234"],
      studyType: "SYSTEMATIC_REVIEW",
      hasTrialReg: false,
      hasEthics: false,
    },
  },
];

export const SRS_FIXTURES = [
  {
    id: "complete-rct",
    input: {
      title: "Complete RCT",
      abstract: "A".repeat(150),
      authors: [{ name: "A", affiliations: ["U"] }],
      references: [
        { doi: "10.1/a", verified: true, retracted: false },
        { doi: "10.1/b", verified: true, retracted: false },
      ],
      declarations: {
        ethicsApproval: "IRB approved",
        trialRegistration: "NCT01234567",
        consent: "yes",
      },
      studyType: "RCT",
      consortComplete: 90,
      journalFitScore: 80,
    },
    expectedGate: "FAST_TRACK" as const,
    expectedScoreMin: 90,
  },
  {
    id: "missing-trial-reg",
    input: {
      title: "RCT missing trial",
      abstract: "A".repeat(150),
      authors: [{ name: "A", affiliations: ["U"] }],
      references: [{ doi: "10.1/a", verified: true, retracted: false }],
      declarations: { ethicsApproval: "IRB" },
      studyType: "RCT",
      consortComplete: 80,
      journalFitScore: 70,
    },
    expectedGate: "BLOCK" as const,
  },
  {
    id: "retracted-cite",
    input: {
      title: "Has retraction",
      abstract: "A".repeat(150),
      authors: [{ name: "A", affiliations: ["U"] }],
      references: [{ doi: "10.1/a", verified: true, retracted: true }],
      declarations: {
        ethicsApproval: "IRB",
        trialRegistration: "NCT01234567",
      },
      studyType: "RCT",
      consortComplete: 90,
      journalFitScore: 80,
    },
    expectedGate: "BLOCK" as const,
  },
  {
    id: "fast-track",
    input: {
      title: "Excellent paper",
      abstract: "A".repeat(200),
      authors: [
        { name: "A", affiliations: ["U"] },
        { name: "B", affiliations: ["U"] },
      ],
      references: Array.from({ length: 5 }, (_, i) => ({
        doi: `10.1/${i}`,
        verified: true,
        retracted: false,
      })),
      declarations: {
        ethicsApproval: "IRB approved",
        trialRegistration: "NCT01234567",
        consent: "yes",
        conflicts: "None",
        dataAvailability: "Available",
      },
      studyType: "RCT",
      consortComplete: 100,
      journalFitScore: 95,
      coverLetterReady: true,
      formatReady: true,
    },
    expectedGate: "FAST_TRACK" as const,
    expectedScoreMin: 90,
  },
];

export const REJECTION_FIXTURES = [
  {
    id: "scope",
    letter:
      "Thank you for your submission. We feel this manuscript would be better suited for a specialty diabetes journal rather than our general medicine readership. The methodology appears sound.",
    expected: "SCOPE_MISMATCH",
  },
  {
    id: "methods",
    letter:
      "After careful consideration, we must reject due to methodological concerns. The study appears underpowered and the statistical analysis is inadequate for the sample size.",
    expected: "METHODOLOGY",
  },
  {
    id: "format",
    letter:
      "Your submission is incomplete. Please correct the reference style and provide the CONSORT checklist. Word limit for the abstract was exceeded.",
    expected: "FORMATTING",
  },
  {
    id: "significance",
    letter:
      "While interesting, the novelty and significance of the findings are not sufficient for our journal's priority at this time.",
    expected: "SIGNIFICANCE",
  },
  {
    id: "ethics",
    letter:
      "We cannot proceed without ethics approval documentation and trial registration declaration in the manuscript.",
    expected: "ETHICS",
  },
  {
    id: "post-review",
    letter:
      "After peer review, the reviewers raised substantial concerns. We recommend major revision before considering resubmission elsewhere.",
    expected: "POST_REVIEW",
  },
];
