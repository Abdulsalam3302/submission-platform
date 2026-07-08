export type WaterfallTier = "T1_STRETCH" | "T2_PRIMARY" | "T3_FALLBACK" | "T4_SAFETY";

export interface JournalCandidate {
  id: string;
  name: string;
  publisher?: string;
  impactFactor?: number;
  fitScore: number;
  deskRejectRisk: number;
  openAccess?: boolean;
  timeToDecisionWeeks?: number;
}

export interface WaterfallItem {
  journal: JournalCandidate;
  tier: WaterfallTier;
  orderIndex: number;
  rationale: string;
}

export type OptimizerMode = "balanced" | "fast" | "impact" | "open_access";

function tierLabel(t: WaterfallTier): string {
  const labels: Record<WaterfallTier, string> = {
    T1_STRETCH: "Stretch",
    T2_PRIMARY: "Best fit",
    T3_FALLBACK: "Fallback",
    T4_SAFETY: "Safety net",
  };
  return labels[t];
}

export { tierLabel };

export function buildWaterfall(
  candidates: JournalCandidate[],
  mode: OptimizerMode = "balanced"
): WaterfallItem[] {
  let sorted = [...candidates];

  if (mode === "fast") {
    sorted.sort((a, b) => (a.timeToDecisionWeeks ?? 99) - (b.timeToDecisionWeeks ?? 99));
  } else if (mode === "impact") {
    sorted.sort((a, b) => (b.impactFactor ?? 0) - (a.impactFactor ?? 0));
  } else if (mode === "open_access") {
    sorted.sort((a, b) => Number(b.openAccess) - Number(a.openAccess));
  } else {
    sorted.sort((a, b) => b.fitScore - a.fitScore);
  }

  // Ensure a stretch journal exists: promote highest-IF candidate to front if needed
  if (sorted.length >= 4 && mode === "balanced") {
    const stretchIdx = sorted.findIndex(
      (j) => (j.impactFactor ?? 0) >= 5 || j.deskRejectRisk >= 60
    );
    if (stretchIdx > 0) {
      const [stretch] = sorted.splice(stretchIdx, 1);
      sorted.unshift(stretch);
    } else if (stretchIdx < 0) {
      // Force highest IF as stretch
      const byIf = [...sorted].sort((a, b) => (b.impactFactor ?? 0) - (a.impactFactor ?? 0));
      if (byIf[0] && byIf[0] !== sorted[0]) {
        sorted = [byIf[0], ...sorted.filter((j) => j.id !== byIf[0].id)];
      }
    }
  }

  const tiers: WaterfallTier[] = ["T1_STRETCH", "T2_PRIMARY", "T3_FALLBACK", "T4_SAFETY"];

  return sorted.slice(0, 8).map((journal, i) => {
    let tier: WaterfallTier;
    if (sorted.length >= 4) {
      if (i === 0) tier = "T1_STRETCH";
      else if (i === 1) tier = "T2_PRIMARY";
      else if (i === 2) tier = "T3_FALLBACK";
      else tier = "T4_SAFETY";
    } else {
      tier = tiers[Math.min(i, 3)];
    }

    return {
      journal,
      tier,
      orderIndex: i,
      rationale: `${tierLabel(tier)} — fit ${Math.round(journal.fitScore)}%, desk risk ~${Math.round(journal.deskRejectRisk)}%`,
    };
  });
}
