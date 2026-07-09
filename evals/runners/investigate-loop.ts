/**
 * Investigation + eval evolution runner.
 *
 * Asks open-ended quality questions across metrics, repo health, UX,
 * compliance, agents, and practical benefits — then ranks actionable gaps.
 *
 * Usage: npx tsx evals/runners/investigate-loop.ts
 *        npm run eval:investigate
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "fs";
import path from "path";
import { execSync } from "child_process";
import { computeVelocityStats } from "../../packages/velocity";

type Impact = "critical" | "high" | "medium" | "low";
type Status = "pass" | "fail" | "warn";
type Category =
  | "metrics"
  | "repo_health"
  | "functions"
  | "ux"
  | "compliance"
  | "agents"
  | "benefits";

interface Finding {
  id: string;
  category: Category;
  question: string;
  status: Status;
  impact: Impact;
  evidence: string;
  action?: string;
  score?: number;
}

interface InvestigationReport {
  generatedAt: string;
  iterationHint: string;
  overallScore: number;
  previousOverall?: number;
  regression: boolean;
  metricsOverall: number;
  findings: Finding[];
  gaps: Finding[];
  openQuestions: string[];
  summary: {
    passed: number;
    failed: number;
    warned: number;
    total: number;
  };
}

const IMPACT_WEIGHT: Record<Impact, number> = {
  critical: 1.0,
  high: 0.75,
  medium: 0.45,
  low: 0.2,
};

const ROOT = process.cwd();

function readText(rel: string): string | null {
  const full = path.join(ROOT, rel);
  if (!existsSync(full)) return null;
  return readFileSync(full, "utf-8");
}

function fileExists(rel: string): boolean {
  return existsSync(path.join(ROOT, rel));
}

function listRoutesUnder(dirRel: string): string[] {
  const abs = path.join(ROOT, dirRel);
  if (!existsSync(abs)) return [];
  const out: string[] = [];
  const walk = (dir: string, prefix: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const full = path.join(dir, entry.name);
      const rel = path.join(prefix, entry.name);
      if (entry.isDirectory()) walk(full, rel);
      else if (entry.name === "page.tsx" || entry.name === "route.ts") {
        out.push(rel.replace(/\\/g, "/"));
      }
    }
  };
  walk(abs, dirRel);
  return out;
}

function finding(
  partial: Omit<Finding, "status"> & { status: Status }
): Finding {
  return partial;
}

/** Run existing eval:loop and return its final overall score + report path. */
function runEvalLoop(): { overall: number; reportPath: string | null; ok: boolean; detail: string } {
  try {
    execSync("npx tsx evals/runners/eval-loop.ts", {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf-8",
      timeout: 120_000,
    });
  } catch (e) {
    // eval-loop exits 1 when final cycle fails target — still may have written a report
    const msg = e instanceof Error ? e.message : String(e);
    const report = latestEvalLoopReport();
    if (report) {
      return {
        overall: report.finalOverall ?? 0,
        reportPath: report.path,
        ok: false,
        detail: `eval:loop exited non-zero; finalOverall=${((report.finalOverall ?? 0) * 100).toFixed(1)}%`,
      };
    }
    return { overall: 0, reportPath: null, ok: false, detail: msg.slice(0, 400) };
  }

  const report = latestEvalLoopReport();
  if (!report) {
    return { overall: 0, reportPath: null, ok: false, detail: "No eval-loop report written" };
  }
  return {
    overall: report.finalOverall ?? 0,
    reportPath: report.path,
    ok: !!report.allCyclesPassed,
    detail: `finalOverall=${((report.finalOverall ?? 0) * 100).toFixed(1)}% report=${path.basename(report.path)}`,
  };
}

function latestEvalLoopReport(): {
  path: string;
  finalOverall?: number;
  allCyclesPassed?: boolean;
} | null {
  const dir = path.join(ROOT, "evals/reports");
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir)
    .filter((f) => f.startsWith("eval-loop-") && f.endsWith(".json"))
    .map((f) => ({ f, t: path.join(dir, f) }))
    .sort((a, b) => {
      const am = a.f.match(/eval-loop-(\d+)/);
      const bm = b.f.match(/eval-loop-(\d+)/);
      return Number(bm?.[1] ?? 0) - Number(am?.[1] ?? 0);
    });
  if (!files.length) return null;
  try {
    const data = JSON.parse(readFileSync(files[0].t, "utf-8"));
    return {
      path: files[0].t,
      finalOverall: data.finalOverall,
      allCyclesPassed: data.allCyclesPassed,
    };
  } catch {
    return null;
  }
}

function previousInvestigateOverall(): number | undefined {
  const dir = path.join(ROOT, "evals/reports");
  if (!existsSync(dir)) return undefined;
  const files = readdirSync(dir)
    .filter((f) => f.startsWith("investigate-") && f.endsWith(".json"))
    .sort((a, b) => {
      const am = a.match(/investigate-(\d+)/);
      const bm = b.match(/investigate-(\d+)/);
      return Number(bm?.[1] ?? 0) - Number(am?.[1] ?? 0);
    });
  if (!files.length) return undefined;
  try {
    const data = JSON.parse(readFileSync(path.join(dir, files[0]), "utf-8"));
    return typeof data.overallScore === "number" ? data.overallScore : undefined;
  } catch {
    return undefined;
  }
}

function checkRepoHealth(): Finding[] {
  const findings: Finding[] = [];
  const pkgRaw = readText("package.json");
  const pkg = pkgRaw ? JSON.parse(pkgRaw) : null;
  const scripts = pkg?.scripts ?? {};

  const requiredScripts = ["dev", "build", "start", "lint", "eval:loop"];
  const missingScripts = requiredScripts.filter((s) => !scripts[s]);
  findings.push(
    finding({
      id: "repo_build_scripts",
      category: "repo_health",
      question: "Do essential npm scripts (dev/build/start/lint/eval:loop) exist?",
      status: missingScripts.length === 0 ? "pass" : "fail",
      impact: "critical",
      evidence:
        missingScripts.length === 0
          ? `All present: ${requiredScripts.join(", ")}`
          : `Missing: ${missingScripts.join(", ")}`,
      action: missingScripts.length
        ? `Add missing scripts to package.json: ${missingScripts.join(", ")}`
        : undefined,
      score: missingScripts.length === 0 ? 1 : 0,
    })
  );

  const criticalRoutes = [
    { rel: "app/page.tsx", label: "/" },
    { rel: "app/login/page.tsx", label: "/login" },
    { rel: "app/dashboard/page.tsx", label: "/dashboard" },
    { rel: "app/upload/page.tsx", label: "/upload" },
    { rel: "app/manuscripts/[id]/page.tsx", label: "/manuscripts/[id]" },
    { rel: "app/api/manuscripts/upload/route.ts", label: "POST /api/manuscripts/upload" },
    { rel: "app/api/files/[...path]/route.ts", label: "GET /api/files/[...path]" },
  ];
  const missingRoutes = criticalRoutes.filter((r) => !fileExists(r.rel));
  findings.push(
    finding({
      id: "repo_critical_routes",
      category: "repo_health",
      question: "Do critical researcher routes and APIs still exist?",
      status: missingRoutes.length === 0 ? "pass" : "fail",
      impact: "critical",
      evidence:
        missingRoutes.length === 0
          ? `All ${criticalRoutes.length} critical routes present`
          : `Missing: ${missingRoutes.map((r) => r.label).join(", ")}`,
      action: missingRoutes.length
        ? `Restore routes: ${missingRoutes.map((r) => r.rel).join(", ")}`
        : undefined,
      score: missingRoutes.length === 0 ? 1 : Math.max(0, 1 - missingRoutes.length / criticalRoutes.length),
    })
  );

  // Pivot target: pricing removed
  const pricingPage = fileExists("app/pricing/page.tsx");
  const nav = readText("components/app-nav.tsx") ?? "";
  const middleware = readText("middleware.ts") ?? "";
  const pricingLinked =
    /href=["']\/pricing["']/.test(nav) ||
    /["']\/pricing["']/.test(middleware) ||
    /Pricing/.test(nav);

  findings.push(
    finding({
      id: "repo_no_pricing",
      category: "repo_health",
      question: "Has monetization/pricing been removed (page + nav + middleware)?",
      status: !pricingPage && !pricingLinked ? "pass" : "fail",
      impact: "high",
      evidence: `pricingPage=${pricingPage} pricingLinked=${pricingLinked}`,
      action:
        pricingPage || pricingLinked
          ? "Delete app/pricing, remove Pricing nav link, drop /pricing from middleware publicPaths"
          : undefined,
      score: !pricingPage && !pricingLinked ? 1 : pricingPage && pricingLinked ? 0 : 0.35,
    })
  );

  // Pivot target: single-role nav (no physician queue)
  const hasPhysicianNav = /Physician queue|\/physician/.test(nav);
  const hasRoleBranch = /PHYSICIAN|ADMIN/.test(nav);
  findings.push(
    finding({
      id: "repo_single_role_nav",
      category: "ux",
      question: "Is navigation single-role (no physician/admin dual-role UX)?",
      status: !hasPhysicianNav && !hasRoleBranch ? "pass" : "fail",
      impact: "high",
      evidence: `physicianNav=${hasPhysicianNav} roleBranch=${hasRoleBranch}`,
      action:
        hasPhysicianNav || hasRoleBranch
          ? "Remove physician queue link and role-conditional nav; keep researcher-only links"
          : undefined,
      score: !hasPhysicianNav && !hasRoleBranch ? 1 : 0,
    })
  );

  const routeCount = listRoutesUnder("app").length;
  findings.push(
    finding({
      id: "repo_route_inventory",
      category: "repo_health",
      question: "Is the app route tree non-empty and discoverable?",
      status: routeCount >= 8 ? "pass" : routeCount > 0 ? "warn" : "fail",
      impact: "low",
      evidence: `${routeCount} page/route files under app/`,
      score: routeCount >= 8 ? 1 : routeCount > 0 ? 0.6 : 0,
    })
  );

  return findings;
}

function checkBenefitsAndFunctions(): Finding[] {
  const findings: Finding[] = [];

  // Time-save claims
  let velocityOk = false;
  let velocityDetail = "";
  try {
    const stats = computeVelocityStats({
      attemptCount: 3,
      packagesGenerated: 3,
      researcherActiveMinutes: 45,
    });
    velocityOk = stats.hoursSavedVsDiy > 0;
    velocityDetail = `hoursSavedVsDiy=${stats.hoursSavedVsDiy} (3 attempts, 45 active min)`;
  } catch (e) {
    velocityDetail = e instanceof Error ? e.message : "velocity failed";
  }
  const dash = readText("app/dashboard/page.tsx") ?? "";
  const claimsSurfaced = /hoursSavedVsDiy|h saved|less admin time|~90%/.test(
    dash + (readText("app/page.tsx") ?? "")
  );
  findings.push(
    finding({
      id: "benefit_time_save",
      category: "benefits",
      question: "Are time-save claims backed by velocity math and surfaced in UX?",
      status: velocityOk && claimsSurfaced ? "pass" : velocityOk ? "warn" : "fail",
      impact: "high",
      evidence: `${velocityDetail}; claimsSurfaced=${claimsSurfaced}`,
      action:
        !velocityOk || !claimsSurfaced
          ? "Ensure packages/velocity computes positive savings and dashboard/home show the claim"
          : undefined,
      score: velocityOk && claimsSurfaced ? 1 : velocityOk ? 0.7 : 0.2,
    })
  );

  // Approval gates (researcher proof / approve route)
  const approveRoute = fileExists("app/api/attempts/[id]/approve/route.ts");
  const approveSrc = readText("app/api/attempts/[id]/approve/route.ts") ?? "";
  const hasGateTransition =
    /AWAITING_RESEARCHER_PROOF|PHYSICIAN_SUBMITTING|APPROVED|approve/i.test(approveSrc);
  const workspace = readText("components/manuscript-workspace.tsx") ?? "";
  const uiGate = /approve|proof|AWAITING_RESEARCHER_PROOF/i.test(workspace);
  findings.push(
    finding({
      id: "benefit_approval_gates",
      category: "functions",
      question: "Do approval gates exist so packages cannot submit without user confirmation?",
      status: approveRoute && (hasGateTransition || uiGate) ? "pass" : "fail",
      impact: "critical",
      evidence: `approveRoute=${approveRoute} gateTransition=${hasGateTransition} uiGate=${uiGate}`,
      action:
        !approveRoute
          ? "Keep/restore app/api/attempts/[id]/approve and wire proof approval in workspace UI"
          : undefined,
      score: approveRoute && (hasGateTransition || uiGate) ? 1 : approveRoute ? 0.5 : 0,
    })
  );

  // Parallel ethics
  const reviewRoute = readText("app/api/physician/attempts/[id]/review/route.ts") ?? "";
  const schema = readText("prisma/schema.prisma") ?? "";
  const parallelField =
    /parallelApproved/.test(reviewRoute) ||
    /parallelApproved/.test(schema) ||
    /parallel.?approv/i.test(workspace);
  const ethicsExtract = /ethicsApproval|ETHICS|IRB/.test(
    readText("packages/extraction/index.ts") ?? ""
  );
  findings.push(
    finding({
      id: "benefit_parallel_ethics",
      category: "compliance",
      question: "Is parallel-submission ethics approval modeled (flag + ethics extraction)?",
      status: parallelField && ethicsExtract ? "pass" : parallelField || ethicsExtract ? "warn" : "fail",
      impact: "high",
      evidence: `parallelField=${parallelField} ethicsExtract=${ethicsExtract}`,
      action:
        !parallelField || !ethicsExtract
          ? "Retain parallelApproved on reviews and ethics extraction; surface ethics gate before parallel submit"
          : undefined,
      score: parallelField && ethicsExtract ? 1 : parallelField || ethicsExtract ? 0.55 : 0.15,
    })
  );

  // File downloads
  const filesRoute = readText("app/api/files/[...path]/route.ts") ?? "";
  const storage = readText("lib/storage.ts") ?? "";
  const traversalGuard = /\.\./.test(filesRoute);
  const hasRead = /readUpload/.test(filesRoute) && /readUpload|readFile/.test(storage);
  findings.push(
    finding({
      id: "benefit_file_downloads",
      category: "functions",
      question: "Do file downloads work safely (route + storage + path traversal guard)?",
      status: hasRead && traversalGuard ? "pass" : "fail",
      impact: "critical",
      evidence: `hasRead=${hasRead} traversalGuard=${traversalGuard}`,
      action:
        !hasRead || !traversalGuard
          ? "Ensure /api/files uses readUpload and rejects '..' paths"
          : undefined,
      score: hasRead && traversalGuard ? 1 : 0.2,
    })
  );

  // Study-type auto-detect (pivot)
  const uploadPage = readText("app/upload/page.tsx") ?? "";
  const manualStudyType =
    /studyType|study-type|Study type/i.test(uploadPage) &&
    /<select|<option|dropdown/i.test(uploadPage);
  const extractionHasStudy = /studyTypeHint|RCT|COHORT/.test(
    readText("packages/extraction/index.ts") ?? ""
  );
  findings.push(
    finding({
      id: "ux_auto_study_type",
      category: "ux",
      question: "Is study type auto-detected (no manual upload dropdown)?",
      status: !manualStudyType && extractionHasStudy ? "pass" : manualStudyType ? "fail" : "warn",
      impact: "medium",
      evidence: `manualStudyType=${manualStudyType} extractionHasStudy=${extractionHasStudy}`,
      action: manualStudyType
        ? "Remove study-type dropdown from upload; show detected type from extraction"
        : undefined,
      score: !manualStudyType && extractionHasStudy ? 1 : manualStudyType ? 0.2 : 0.6,
    })
  );

  return findings;
}

function checkAgentsAndCompliance(): Finding[] {
  const findings: Finding[] = [];

  const agentScript = fileExists("agents/playwright/run-em-prefill.ts");
  const agentNpm = (() => {
    const pkg = readText("package.json");
    if (!pkg) return false;
    return /"agent:em"/.test(pkg);
  })();
  findings.push(
    finding({
      id: "agents_playwright_present",
      category: "agents",
      question: "Is the Playwright EM pre-fill agent wired and runnable?",
      status: agentScript && agentNpm ? "pass" : agentScript || agentNpm ? "warn" : "fail",
      impact: "medium",
      evidence: `scriptFile=${agentScript} npmScript=${agentNpm}`,
      action:
        !agentScript || !agentNpm
          ? "Keep agents/playwright/run-em-prefill.ts and package.json agent:em script"
          : undefined,
      score: agentScript && agentNpm ? 1 : 0.4,
    })
  );

  const agentRuns = fileExists("app/api/internal/agent-runs/route.ts");
  findings.push(
    finding({
      id: "agents_webhook_route",
      category: "agents",
      question: "Can agents report runs via the internal webhook route?",
      status: agentRuns ? "pass" : "warn",
      impact: "low",
      evidence: `agentRunsRoute=${agentRuns}`,
      action: !agentRuns
        ? "Restore app/api/internal/agent-runs for agent status callbacks"
        : undefined,
      score: agentRuns ? 1 : 0.4,
    })
  );

  const integrity = fileExists("packages/integrity/index.ts");
  const srs = fileExists("packages/srs/index.ts");
  const equator = fileExists("packages/equator/index.ts");
  findings.push(
    finding({
      id: "compliance_packages",
      category: "compliance",
      question: "Are medical compliance packages (SRS, integrity, EQUATOR) present?",
      status: integrity && srs && equator ? "pass" : "fail",
      impact: "high",
      evidence: `srs=${srs} integrity=${integrity} equator=${equator}`,
      action:
        !integrity || !srs || !equator
          ? "Do not remove packages/srs, packages/integrity, or packages/equator"
          : undefined,
      score: [srs, integrity, equator].filter(Boolean).length / 3,
    })
  );

  const metricsDoc = fileExists("docs/METRICS.md");
  findings.push(
    finding({
      id: "metrics_documented",
      category: "metrics",
      question: "Are metrics and the evolution loop documented for operators?",
      status: metricsDoc ? "pass" : "fail",
      impact: "medium",
      evidence: `docs/METRICS.md=${metricsDoc}`,
      action: !metricsDoc ? "Document metrics + evolve-loop usage in docs/METRICS.md" : undefined,
      score: metricsDoc ? 1 : 0,
    })
  );

  return findings;
}

function scoreFindings(findings: Finding[]): number {
  let weighted = 0;
  let total = 0;
  for (const f of findings) {
    const w = IMPACT_WEIGHT[f.impact];
    const s = typeof f.score === "number" ? f.score : f.status === "pass" ? 1 : f.status === "warn" ? 0.5 : 0;
    weighted += s * w;
    total += w;
  }
  return total ? weighted / total : 0;
}

function openEndedQuestions(): string[] {
  return [
    "Which metric is most likely to regress after the single-role / no-pricing pivot?",
    "Does removing the physician queue weaken medical compliance gates, or is researcher self-approval enough?",
    "Are time-save claims still honest after UX simplification?",
    "Can parallel journal prep proceed without an explicit ethics/parallel-approval control?",
    "Do file download links still work for generated packages after storage/path changes?",
    "Is the Playwright agent still reachable from a single-role researcher flow?",
    "What is the smallest fixture change that would raise the weakest extraction metric?",
    "Are critical routes still protected by middleware after publicPaths changes?",
  ];
}

function printReport(report: InvestigationReport) {
  console.log("\n═══ INVESTIGATION LOOP ═══");
  console.log(`Overall: ${(report.overallScore * 100).toFixed(1)}%`);
  console.log(`Metrics (eval:loop): ${(report.metricsOverall * 100).toFixed(1)}%`);
  if (report.previousOverall != null) {
    const delta = report.overallScore - report.previousOverall;
    console.log(
      `Delta vs previous: ${delta >= 0 ? "+" : ""}${(delta * 100).toFixed(1)}pp` +
        (report.regression ? "  ⚠ REGRESSION" : "")
    );
  }
  console.log(
    `Findings: ${report.summary.passed} pass / ${report.summary.warned} warn / ${report.summary.failed} fail`
  );

  console.log("\n── Open questions ──");
  for (const q of report.openQuestions) {
    console.log(`  ? ${q}`);
  }

  if (report.gaps.length) {
    console.log("\n── Actionable gaps (by impact) ──");
    const order: Impact[] = ["critical", "high", "medium", "low"];
    const sorted = [...report.gaps].sort(
      (a, b) => order.indexOf(a.impact) - order.indexOf(b.impact)
    );
    for (const g of sorted) {
      const mark = g.status === "fail" ? "✗" : "!";
      console.log(
        `  ${mark} [${g.impact}] ${g.id}\n     Q: ${g.question}\n     ${g.evidence}` +
          (g.action ? `\n     → ${g.action}` : "")
      );
    }
  } else {
    console.log("\n── No actionable gaps ──");
  }
}

function main() {
  console.log("SubmitUntil — investigation + evolution cycle\n");

  const previousOverall = previousInvestigateOverall();
  const findings: Finding[] = [];

  console.log("Running eval:loop metrics…");
  const metrics = runEvalLoop();
  findings.push(
    finding({
      id: "metrics_eval_loop",
      category: "metrics",
      question: "Do all defined product metrics meet the 5-cycle eval:loop targets?",
      status: metrics.ok && metrics.overall >= 0.96 ? "pass" : metrics.overall >= 0.8 ? "warn" : "fail",
      impact: "critical",
      evidence: metrics.detail,
      action: !metrics.ok
        ? "Inspect latest evals/reports/eval-loop-*.json and fix failing package metrics/fixtures"
        : undefined,
      score: metrics.overall,
    })
  );

  findings.push(...checkRepoHealth());
  findings.push(...checkBenefitsAndFunctions());
  findings.push(...checkAgentsAndCompliance());

  const overallScore = scoreFindings(findings);
  const REGRESSION_THRESHOLD = 0.1; // 10pp absolute drop
  const regression =
    previousOverall != null && overallScore < previousOverall - REGRESSION_THRESHOLD;

  const gaps = findings.filter((f) => f.status !== "pass");
  const report: InvestigationReport = {
    generatedAt: new Date().toISOString(),
    iterationHint: "Run via npm run eval:evolve or scripts/evolve-loop.sh",
    overallScore,
    previousOverall,
    regression,
    metricsOverall: metrics.overall,
    findings,
    gaps,
    openQuestions: openEndedQuestions(),
    summary: {
      passed: findings.filter((f) => f.status === "pass").length,
      failed: findings.filter((f) => f.status === "fail").length,
      warned: findings.filter((f) => f.status === "warn").length,
      total: findings.length,
    },
  };

  const reportDir = path.join(ROOT, "evals/reports");
  mkdirSync(reportDir, { recursive: true });
  const stamp = Date.now();
  const reportPath = path.join(reportDir, `investigate-${stamp}.json`);
  writeFileSync(reportPath, JSON.stringify(report, null, 2));

  // Compact latest pointer for the shell evolve loop
  const latestPath = path.join(reportDir, "investigate-latest.json");
  writeFileSync(
    latestPath,
    JSON.stringify(
      {
        generatedAt: report.generatedAt,
        overallScore: report.overallScore,
        previousOverall: report.previousOverall,
        regression: report.regression,
        metricsOverall: report.metricsOverall,
        gapCount: report.gaps.length,
        reportPath,
      },
      null,
      2
    )
  );

  printReport(report);
  console.log(`\nReport: ${reportPath}`);
  console.log(`Latest: ${latestPath}`);

  if (regression) {
    console.error(
      `\nREGRESSION: overall dropped >${REGRESSION_THRESHOLD * 100}pp ` +
        `(${((previousOverall ?? 0) * 100).toFixed(1)}% → ${(overallScore * 100).toFixed(1)}%)`
    );
    process.exit(2);
  }

  if (report.summary.failed > 0) process.exit(1);
}

main();
