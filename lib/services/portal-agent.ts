/**
 * In-process portal pre-fill stubs for MDPI / Editorial Manager (Springer) / ScholarOne / Medknow.
 * Simulates Playwright worker progress and pauses at user_final_submit checkpoint.
 */

export type PortalAdapter = "mdpi" | "editorial-manager" | "scholarone" | "medknow" | "elsevier";

export function resolveAdapter(systemType?: string | null, publisher?: string | null): PortalAdapter {
  const s = (systemType ?? "").toLowerCase();
  const p = (publisher ?? "").toLowerCase();
  if (s.includes("mdpi") || p.includes("mdpi")) return "mdpi";
  if (s.includes("medknow") || p.includes("medknow")) return "medknow";
  if (s.includes("scholarone") || p.includes("wiley")) return "scholarone";
  if (s.includes("elsevier") || p.includes("elsevier")) return "elsevier";
  return "editorial-manager";
}

const ADAPTER_STEPS: Record<PortalAdapter, string[]> = {
  mdpi: ["open_susy", "login_stub", "upload_manuscript", "fill_metadata", "attach_cover_letter", "build_pdf"],
  "editorial-manager": ["open_em", "login_stub", "new_submission", "upload_files", "metadata", "build_pdf"],
  scholarone: ["open_mc", "login_stub", "start_submission", "upload", "questions", "review_pdf"],
  medknow: ["open_jow", "login_stub", "upload", "author_details", "checklist", "preview"],
  elsevier: ["open_em", "login_stub", "upload", "declarations", "build_pdf"],
};

export async function runPortalPrefillStub(opts: {
  adapter: PortalAdapter;
  journalName: string;
  onStep?: (step: string) => void;
}): Promise<{
  status: "CHECKPOINT";
  checkpoint: "user_final_submit";
  logs: string[];
  screenshots: string[];
  note: string;
}> {
  const steps = ADAPTER_STEPS[opts.adapter];
  const logs: string[] = [];

  for (const step of steps) {
    await new Promise((r) => setTimeout(r, 40));
    const line = `[${opts.adapter}] ${step} — ${opts.journalName}`;
    logs.push(line);
    opts.onStep?.(line);
  }

  logs.push(`CHECKPOINT: user_final_submit — awaiting author approval before final Submit`);

  return {
    status: "CHECKPOINT",
    checkpoint: "user_final_submit",
    logs,
    screenshots: [`stub://${opts.adapter}/preview.png`],
    note: "Stub pre-fill complete. Connect real Playwright credentials for live portal automation.",
  };
}
