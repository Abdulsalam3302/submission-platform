/**
 * Playwright EM pre-fill runner (stub — wire to real portal in production).
 * Usage: MANUSCRIPT_ID=... ATTEMPT_ID=... npx tsx agents/playwright/run-em-prefill.ts
 */
const attemptId = process.env.ATTEMPT_ID;
const webhook = process.env.AGENT_WEBHOOK_SECRET ?? "dev-agent-secret";
const base = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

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
      adapter: "editorial-manager",
    }),
  });
  const { runId } = await start.json();

  console.log("Simulating EM pre-fill…");
  await new Promise((r) => setTimeout(r, 1000));

  await fetch(`${base}/api/internal/agent-runs`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-agent-secret": webhook },
    body: JSON.stringify({
      runId,
      attemptId,
      status: "CHECKPOINT",
      checkpoint: "physician_final_submit",
      logs: ["login", "upload", "metadata", "build_pdf"],
    }),
  });

  console.log("Checkpoint reached: physician_final_submit");
}

main().catch(console.error);
