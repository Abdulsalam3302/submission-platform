# Metrics & Eval Loop

## Defined metrics (14)

| Metric | Target | Weight |
|--------|--------|--------|
| Title extraction accuracy | ≥95% | 1.2 |
| Author recall | ≥90% | 1.0 |
| Abstract extraction | 100% | 1.2 |
| DOI recall | ≥90% | 1.0 |
| Study type classification | ≥95% | 1.1 |
| Trial registration detection | 100% | 1.3 |
| Ethics statement detection | ≥95% | 1.2 |
| SRS gate correctness | ≥95% | 1.4 |
| SRS score calibration | ≥90% | 1.0 |
| Rejection DNA accuracy | ≥95% | 1.3 |
| Waterfall tier coverage (T1–T4) | 100% | 0.8 |
| Integrity critical checks | 100% | 1.2 |
| Sequential pipeline safety | 100% | 1.5 |
| End-to-end demo path | 100% | 1.5 |

## 5-cycle targets

| Cycle | Overall target | Result |
|-------|----------------|--------|
| 1 | 70% | **100%** |
| 2 | 80% | **100%** |
| 3 | 88% | **100%** |
| 4 | 93% | **100%** |
| 5 | 96% | **100%** |

## Improvements applied during the loop

1. **Abstract extraction** — structured abstracts (Background/Methods/Results) no longer truncated at first "Methods" label
2. **Author names** — strip `Dr.` / credentials cleanly (`Sarah Ahmed` not `. Sarah Ahmed`)
3. **SRS gates** — `formatReady` / `coverLetterReady` flags; FAST_TRACK when score ≥90
4. **Rejection DNA** — weighted multi-pattern scoring (6/6 fixtures)
5. **Waterfall** — always assigns T1→T4 when ≥4 journals; promotes high-IF to stretch
6. **Ethics** — systematic reviews don't require IRB; RCTs require trial registration

## Run

```bash
npm run eval:loop         # full 5-cycle suite
npm run eval:srs          # SRS golden check
npm run eval:investigate  # metrics + repo/UX/compliance investigation
npm run eval:all          # srs + loop + investigate
npm run eval:evolve       # 3-hour continuous evolution loop
```

Reports land in `evals/reports/`.

## Investigation loop

`npm run eval:investigate` runs `evals/runners/investigate-loop.ts`, which:

1. Executes the existing `eval:loop` metrics suite
2. Checks **repo health** (build scripts, critical routes, pricing removed, single-role nav)
3. Checks **practical benefits** (time-save claims, approval gates, parallel ethics, file downloads)
4. Asks open-ended quality questions (metrics, UX, compliance, agents)
5. Writes `evals/reports/investigate-<timestamp>.json` plus `investigate-latest.json`
6. Prints actionable gaps ranked by impact (`critical` → `low`)
7. Exits `1` if any check failed, `2` if overall score regressed by >10pp vs the previous investigate report

## 3-hour evolution loop

Run continuous quality evolution (investigate every 5 minutes, up to 36 iterations ≈ 3 hours):

```bash
npm run eval:evolve
# or
./scripts/evolve-loop.sh
```

Optional env overrides:

| Variable | Default | Meaning |
|----------|---------|---------|
| `EVOLVE_INTERVAL_SEC` | `300` | Seconds between iterations |
| `EVOLVE_MAX_ITERATIONS` | `36` | Cap (36 × 5 min = 3 hours) |

Behavior:

- Logs to `evals/reports/evolve-logs/evolve-<stamp>.log`
- Writes a small state file each iteration (`overall`, `best`, `regression`)
- **Stops early** if investigate reports a severe regression (exit code 2)
- **Ctrl+C safe** — finishes the current iteration / interruptible sleep, then exits 130
- Completing all iterations exits 0

Quick smoke (1 iteration, no wait):

```bash
EVOLVE_MAX_ITERATIONS=1 EVOLVE_INTERVAL_SEC=1 npm run eval:evolve
```

## Sample report

After one investigate cycle, reports look like:

- `evals/reports/investigate-<timestamp>.json` — full findings + open questions
- `evals/reports/investigate-latest.json` — compact pointer for the evolve shell loop
- `evals/reports/eval-loop-<timestamp>.json` — nested metrics suite result

Investigate exit codes: `0` all pass, `1` gaps remain (normal during product pivot), `2` severe overall regression (>10pp).

### Gaps currently tracked by investigate (product pivot)

These fail until the parallel product-pivot work lands — do **not** “fix” them inside eval runners by weakening checks:

| Check ID | Expectation |
|----------|-------------|
| `repo_no_pricing` | No `app/pricing`, no Pricing nav, no `/pricing` in middleware |
| `repo_single_role_nav` | No physician queue / role-conditional nav |
| `ux_auto_study_type` | No manual study-type dropdown on upload |

The evolve loop **continues** on exit `1` (gaps) and only **stops early** on exit `2` (regression).
