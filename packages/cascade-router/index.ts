export interface CascadeSuggestion {
  publisher: string;
  fromJournal: string;
  toJournal: string;
  rationale: string;
  reviewPortable: boolean;
}

const PORTFOLIOS: Record<string, Record<string, string[]>> = {
  Elsevier: {
    "The Lancet": ["eClinicalMedicine", "Lancet Regional Health"],
    Lancet: ["eClinicalMedicine", "Heliyon"],
  },
  Wiley: {
    default: ["Wiley Open Access portfolio journal"],
  },
  "Springer Nature": {
    default: ["Scientific Reports", "BMC series specialty"],
  },
};

export function suggestCascade(
  publisher: string,
  fromJournal: string,
  rejectionType: string
): CascadeSuggestion | null {
  if (rejectionType !== "SCOPE_MISMATCH") return null;

  const pub = PORTFOLIOS[publisher];
  if (!pub) return null;

  const targets =
    Object.entries(pub).find(([k]) => fromJournal.toLowerCase().includes(k.toLowerCase()))?.[1] ??
    pub.default;

  if (!targets?.[0]) return null;

  return {
    publisher,
    fromJournal,
    toJournal: targets[0],
    rationale: "Scope mismatch with sound methods — publisher transfer may be faster",
    reviewPortable: publisher === "Wiley" || publisher === "Springer Nature",
  };
}
