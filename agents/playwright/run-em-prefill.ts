/**
 * Playwright portal pre-fill runner (stub — wire to real portal in production).
 * Supports MDPI Susy, Editorial Manager (Springer), ScholarOne, Medknow.
 *
 * Usage: ATTEMPT_ID=... npx tsx agents/playwright/run-em-prefill.ts
 */
const attemptId = process.env.ATTEMPT_ID;
const webhook = process.env.AGENT_WEBHOOK_SECRET ?? "dev-agent-secret";
const base = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
const adapter = process.env.PORTAL_ADAPTER ?? "editorial-manager";

async function main() {
  if (!attemptId) {
    console.error("Set ATTEMPT_ID");
    process.exit(1);
  }

  const start = await fetch(`${base}/api/internal/agent-runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-agent-secret": webhook },
    body: JSON.stringify({
      attemptId,
      agentType: "portal_prefill",
      adapter,
      runNow: false,
    }),
  });
  const { runId } = await start.json();

  console.log(`Simulating ${adapter} pre-fill…`);
  await new Promise((r) => setTimeout(r, 500));

  await fetch(`${base}/api/internal/agent-runs`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-agent-secret": webhook },
    body: JSON.stringify({
      runId,
      attemptId,
      status: "CHECKPOINT",
      checkpoint: "user_final_submit",
      logs: ["login", "upload", "metadata", "build_pdf", "checkpoint"],
    }),
  });

  console.log("Checkpoint reached: user_final_submit (awaiting author final submit)");
}

main().catch(console.error);
