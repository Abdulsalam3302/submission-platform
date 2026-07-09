/**
 * Publisher & journal registry — focus: MDPI, Springer, Wiley, Medknow.
 * Extra: Elsevier family stubs for later expansion.
 */

export type PublisherId = "mdpi" | "springer" | "wiley" | "medknow" | "elsevier";

export interface PublisherJournal {
  id: string;
  name: string;
  publisher: PublisherId;
  publisherName: string;
  issn?: string;
  openAccess: boolean;
  submissionUrl: string;
  editorEmail?: string;
  systemType: "mdpi" | "editorial-manager" | "scholarone" | "medknow" | "elsevier";
  scopeKeywords: string[];
  impactFactor?: number;
  avgDecisionWeeks?: number;
  authorGuidelinesUrl: string;
  allowsParallelPrep: boolean;
  exclusivityRequired: boolean;
}

export const PUBLISHERS: Record<
  PublisherId,
  { name: string; focus: boolean; guidelinesHub: string; copeMember: boolean }
> = {
  mdpi: {
    name: "MDPI",
    focus: true,
    guidelinesHub: "https://www.mdpi.com/authors",
    copeMember: true,
  },
  springer: {
    name: "Springer Nature",
    focus: true,
    guidelinesHub: "https://www.springernature.com/gp/authors",
    copeMember: true,
  },
  wiley: {
    name: "Wiley",
    focus: true,
    guidelinesHub: "https://authorservices.wiley.com/",
    copeMember: true,
  },
  medknow: {
    name: "Medknow (Wolters Kluwer)",
    focus: true,
    guidelinesHub: "https://www.medknow.com/",
    copeMember: true,
  },
  elsevier: {
    name: "Elsevier",
    focus: false,
    guidelinesHub: "https://www.elsevier.com/authors",
    copeMember: true,
  },
};

/** Curated high-value journals for medical researchers */
export const JOURNAL_REGISTRY: PublisherJournal[] = [
  // MDPI (primary focus)
  {
    id: "mdpi-jcm",
    name: "Journal of Clinical Medicine",
    publisher: "mdpi",
    publisherName: "MDPI",
    issn: "2077-0383",
    openAccess: true,
    submissionUrl: "https://susy.mdpi.com/user/manuscripts/upload",
    editorEmail: "jcm@mdpi.com",
    systemType: "mdpi",
    scopeKeywords: ["clinical", "medicine", "patient", "therapy", "diagnosis"],
    impactFactor: 3.0,
    avgDecisionWeeks: 3,
    authorGuidelinesUrl: "https://www.mdpi.com/journal/jcm/instructions",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "mdpi-medicina",
    name: "Medicina",
    publisher: "mdpi",
    publisherName: "MDPI",
    issn: "1648-9144",
    openAccess: true,
    submissionUrl: "https://susy.mdpi.com/user/manuscripts/upload",
    editorEmail: "medicina@mdpi.com",
    systemType: "mdpi",
    scopeKeywords: ["medicine", "clinical", "health", "disease"],
    impactFactor: 2.4,
    avgDecisionWeeks: 3,
    authorGuidelinesUrl: "https://www.mdpi.com/journal/medicina/instructions",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "mdpi-ijerph",
    name: "International Journal of Environmental Research and Public Health",
    publisher: "mdpi",
    publisherName: "MDPI",
    openAccess: true,
    submissionUrl: "https://susy.mdpi.com/user/manuscripts/upload",
    editorEmail: "ijerph@mdpi.com",
    systemType: "mdpi",
    scopeKeywords: ["public health", "epidemiology", "environment", "population"],
    impactFactor: 0,
    avgDecisionWeeks: 4,
    authorGuidelinesUrl: "https://www.mdpi.com/journal/ijerph/instructions",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "mdpi-diagnostics",
    name: "Diagnostics",
    publisher: "mdpi",
    publisherName: "MDPI",
    openAccess: true,
    submissionUrl: "https://susy.mdpi.com/user/manuscripts/upload",
    editorEmail: "diagnostics@mdpi.com",
    systemType: "mdpi",
    scopeKeywords: ["diagnostic", "imaging", "biomarker", "laboratory"],
    impactFactor: 3.0,
    avgDecisionWeeks: 3,
    authorGuidelinesUrl: "https://www.mdpi.com/journal/diagnostics/instructions",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "mdpi-healthcare",
    name: "Healthcare",
    publisher: "mdpi",
    publisherName: "MDPI",
    openAccess: true,
    submissionUrl: "https://susy.mdpi.com/user/manuscripts/upload",
    editorEmail: "healthcare@mdpi.com",
    systemType: "mdpi",
    scopeKeywords: ["healthcare", "nursing", "health services", "quality"],
    impactFactor: 2.4,
    avgDecisionWeeks: 3,
    authorGuidelinesUrl: "https://www.mdpi.com/journal/healthcare/instructions",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  // Springer Nature (primary focus)
  {
    id: "springer-bmc-med",
    name: "BMC Medicine",
    publisher: "springer",
    publisherName: "Springer Nature",
    openAccess: true,
    submissionUrl: "https://www.editorialmanager.com/bcme/",
    systemType: "editorial-manager",
    scopeKeywords: ["medicine", "clinical", "translational", "health"],
    impactFactor: 7.0,
    avgDecisionWeeks: 8,
    authorGuidelinesUrl: "https://bmcmedicine.biomedcentral.com/submission-guidelines",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "springer-sci-rep",
    name: "Scientific Reports",
    publisher: "springer",
    publisherName: "Springer Nature",
    openAccess: true,
    submissionUrl: "https://mts-nature.nature.com/",
    systemType: "editorial-manager",
    scopeKeywords: ["science", "medicine", "biology", "clinical"],
    impactFactor: 3.8,
    avgDecisionWeeks: 6,
    authorGuidelinesUrl: "https://www.nature.com/srep/author-instructions",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "springer-bmc-public",
    name: "BMC Public Health",
    publisher: "springer",
    publisherName: "Springer Nature",
    openAccess: true,
    submissionUrl: "https://www.editorialmanager.com/buph/",
    systemType: "editorial-manager",
    scopeKeywords: ["public health", "epidemiology", "prevention", "population"],
    impactFactor: 3.5,
    avgDecisionWeeks: 8,
    authorGuidelinesUrl: "https://bmcpublichealth.biomedcentral.com/submission-guidelines",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "springer-trials",
    name: "Trials",
    publisher: "springer",
    publisherName: "Springer Nature",
    openAccess: true,
    submissionUrl: "https://www.editorialmanager.com/trls/",
    systemType: "editorial-manager",
    scopeKeywords: ["trial", "randomized", "protocol", "RCT", "clinical trial"],
    impactFactor: 2.0,
    avgDecisionWeeks: 6,
    authorGuidelinesUrl: "https://trialsjournal.biomedcentral.com/submission-guidelines",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  // Wiley
  {
    id: "wiley-jom",
    name: "Journal of Evaluation in Clinical Practice",
    publisher: "wiley",
    publisherName: "Wiley",
    openAccess: false,
    submissionUrl: "https://wiley.atyponrex.com/",
    systemType: "scholarone",
    scopeKeywords: ["clinical practice", "evidence", "quality", "evaluation"],
    avgDecisionWeeks: 10,
    authorGuidelinesUrl: "https://onlinelibrary.wiley.com/page/journal/13652753/homepage/forauthors.html",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "wiley-clinical",
    name: "Clinical Endocrinology",
    publisher: "wiley",
    publisherName: "Wiley",
    openAccess: false,
    submissionUrl: "https://mc.manuscriptcentral.com/cen",
    systemType: "scholarone",
    scopeKeywords: ["endocrinology", "diabetes", "hormone", "metabolic"],
    avgDecisionWeeks: 8,
    authorGuidelinesUrl: "https://onlinelibrary.wiley.com/page/journal/13652265/homepage/forauthors.html",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  // Medknow
  {
    id: "medknow-jpgm",
    name: "Journal of Postgraduate Medicine",
    publisher: "medknow",
    publisherName: "Medknow",
    openAccess: true,
    submissionUrl: "https://review.jow.medknow.com/jpgm",
    systemType: "medknow",
    scopeKeywords: ["medicine", "postgraduate", "clinical", "case"],
    avgDecisionWeeks: 12,
    authorGuidelinesUrl: "https://journals.lww.com/jpostm/Pages/instructionsforauthors.aspx",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  {
    id: "medknow-ijmr",
    name: "Indian Journal of Medical Research",
    publisher: "medknow",
    publisherName: "Medknow",
    openAccess: true,
    submissionUrl: "https://review.jow.medknow.com/ijmr",
    systemType: "medknow",
    scopeKeywords: ["medical research", "india", "public health", "clinical"],
    avgDecisionWeeks: 14,
    authorGuidelinesUrl: "https://journals.lww.com/ijmr/pages/default.aspx",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
  // Elsevier (extra / later)
  {
    id: "elsevier-heliyon",
    name: "Heliyon",
    publisher: "elsevier",
    publisherName: "Elsevier",
    openAccess: true,
    submissionUrl: "https://www.editorialmanager.com/heliyon/",
    systemType: "elsevier",
    scopeKeywords: ["multidisciplinary", "science", "medicine"],
    avgDecisionWeeks: 8,
    authorGuidelinesUrl: "https://www.cell.com/heliyon/authors",
    allowsParallelPrep: true,
    exclusivityRequired: true,
  },
];

export function matchJournalsForManuscript(input: {
  abstract?: string;
  title?: string;
  studyType?: string;
  publishers?: PublisherId[];
  limit?: number;
}): { journal: PublisherJournal; fitScore: number }[] {
  const text = `${input.title ?? ""} ${input.abstract ?? ""}`.toLowerCase();
  const allowed = input.publishers ?? (["mdpi", "springer", "wiley", "medknow"] as PublisherId[]);
  const focusBoost = new Set<PublisherId>(["mdpi", "springer"]);

  const scored = JOURNAL_REGISTRY.filter((j) => allowed.includes(j.publisher)).map((journal) => {
    let fit = 40;
    for (const kw of journal.scopeKeywords) {
      if (text.includes(kw.toLowerCase())) fit += 12;
    }
    if (input.studyType === "RCT" && journal.scopeKeywords.some((k) => /trial|clinical|medicine/i.test(k))) {
      fit += 10;
    }
    if (input.studyType === "SYSTEMATIC_REVIEW" && /review|prisma|meta/i.test(text)) fit += 8;
    if (focusBoost.has(journal.publisher)) fit += 8;
    if (journal.openAccess) fit += 4;
    fit = Math.min(98, fit);
    return { journal, fitScore: fit };
  });

  scored.sort((a, b) => b.fitScore - a.fitScore);
  return scored.slice(0, input.limit ?? 8);
}

export function getJournalById(id: string): PublisherJournal | undefined {
  return JOURNAL_REGISTRY.find((j) => j.id === id);
}
