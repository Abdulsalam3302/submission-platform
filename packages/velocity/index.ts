export interface VelocityStats {
  hoursSavedVsDiy: number;
  daysFasterFirstSubmit: number;
  deskRejectRisksEliminated: number;
  packagesGenerated: number;
  submissionsCompleted: number;
}

const DIY_HOURS_PER_ATTEMPT = 12;

export function computeVelocityStats(input: {
  attemptCount: number;
  packagesGenerated: number;
  researcherActiveMinutes: number;
}): VelocityStats {
  const saved = Math.max(
    0,
    DIY_HOURS_PER_ATTEMPT * input.attemptCount - input.researcherActiveMinutes / 60
  );
  return {
    hoursSavedVsDiy: Math.round(saved * 10) / 10,
    daysFasterFirstSubmit: 5,
    deskRejectRisksEliminated: input.packagesGenerated > 0 ? 3 : 0,
    packagesGenerated: input.packagesGenerated,
    submissionsCompleted: input.attemptCount,
  };
}
