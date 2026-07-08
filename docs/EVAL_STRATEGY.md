# Evaluation Strategy (Evals)

How we measure quality, correctness, and business outcomes **before, during, and after** launch. Every AI/agent feature ships with an eval gate — no feature goes live without a passing score.

---

## Eval philosophy

| Layer | What we eval | Who validates |
|-------|-------------|---------------|
| **Technical compliance** | Formatting, citations, metadata | Automated (rule-based + AI) |
| **Medical compliance** | CONSORT/STROBE/PRISMA, ethics | Automated + physician sign-off |
| **Strategic fit** | Journal match, desk-reject risk | AI score + physician review |
| **Agent reliability** | Portal pre-fill success | Automated regression + human audit |
| **Business outcomes** | Time saved, SLA, NPS, retention | Product analytics |

Inspired by: [PAT Paper Assessment Tool](https://github.com/bdsp-core/PAT-PaperAssessmentTool) (31-agent readiness), [CheckMyManuscript](https://checkmymanuscript.com/) (80+ checks), [Manusights MRL](https://manusights.com/blog/manuscript-readiness-score-explained.md) (journal-calibrated scoring).

---

## Core metric: Submission Readiness Score (SRS)

**0–100 score, journal-specific.** A paper scoring 85 for PLOS ONE may score 55 for Nature — calibrate per target journal.

### Dimension weights (medical research default)

| Dimension | Weight | Automated | Physician | Eval method |
|-----------|--------|-----------|-----------|-------------|
| Citation integrity | 20% | ✓ | Review flags | Crossref/PubMed verify; retraction check |
| Reporting guidelines | 20% | ✓ | Sign-off | CONSORT/STROBE/PRISMA/STARD checklist |
| Metadata completeness | 15% | ✓ | — | Required fields present |
| Journal formatting | 15% | ✓ | Spot-check | Guideline diff engine |
| Ethics & declarations | 10% | ✓ | Sign-off | IRB, consent, trial reg, COI |
| Journal fit | 10% | ✓ | Override | Scope match vs recent papers |
| Language & structure | 5% | ✓ | — | Section order, abstract limits |
| Cover letter quality | 5% | ✓ | Edit | Claims match manuscript |

### SRS gates (hard blocks)

| Score | Gate | Action |
|-------|------|--------|
| < 60 | **Block** | Cannot enter physician queue; show fix list |
| 60–79 | **Warn** | Physician review with elevated scrutiny |
| ≥ 80 | **Pass** | Standard physician review |
| ≥ 90 | **Fast-track** | Priority queue; minimal physician time |

### Eval dataset (build before Sprint 2)

| Dataset | Size | Purpose |
|---------|------|---------|
| **Golden manuscripts** | 20 | Known-good medical papers with verified metadata |
| **Adversarial manuscripts** | 15 | Missing ethics, bad citations, wrong format |
| **Journal guideline pairs** | 50 | URL → parsed rules JSON (human-verified) |
| **Portal recipes** | 10 | EM/ScholarOne flows with expected outcomes |
| **Rejection letters** | 30 | Classified: scope / science / format / ethics |

Store in `evals/datasets/` with version tags. Re-run on every AI prompt or agent recipe change.

---

## Agent evals (Playwright / OpenClaw / Hermes)

### Portal pre-fill eval

| Metric | Target (MVP) | Target (v1) | Measurement |
|--------|--------------|-------------|-------------|
| Login success rate | ≥ 90% | ≥ 95% | Agent run logs |
| Fields filled correctly | ≥ 85% | ≥ 95% | DOM diff vs expected |
| File upload success | ≥ 95% | ≥ 99% | Portal confirmation |
| Checkpoint reached (before Submit) | ≥ 80% | ≥ 90% | Agent run status |
| Time to checkpoint | < 15 min | < 8 min | Agent run duration |
| Recipe breakage detection | < 24h | < 4h | Monitoring alert |

**Regression suite:** Run against staging journal accounts weekly; block deploy if success rate drops >5%.

### Hermes orchestration eval

| Metric | Target |
|--------|--------|
| Parallel format jobs (5 journals) complete | < 12 min p95 |
| Kanban task failure recovery | Auto-retry 2× then escalate |
| Skill reuse rate | ≥ 40% of portal runs use learned skill by month 3 |

### Extraction eval

| Field | Accuracy target |
|-------|-----------------|
| Title | ≥ 99% |
| Authors (count + order) | ≥ 95% |
| Abstract | ≥ 98% |
| References (count) | ≥ 90% |
| DOI resolution | ≥ 85% of refs |
| Trial registration ID | ≥ 95% when present |
| Study type classification | ≥ 90% |

---

## Physician QA evals

| Metric | Target | Measurement |
|--------|--------|-------------|
| Physician review time | < 25 min p50 | Ops dashboard |
| QA checklist completion | 100% | Audit log |
| Post-submit correction rate | < 5% | Researcher reports within 7 days |
| Parallel ethics approval documented | 100% | Audit log |
| Physician inter-rater agreement (2 physicians) | κ ≥ 0.75 | Sample 20 cases/quarter |

---

## Business & UX evals

| Metric | Target (Month 3) | Target (Month 12) |
|--------|------------------|-------------------|
| Upload → first submit (calendar) | < 72 hours | < 48 hours |
| Researcher active time per attempt | < 45 min | < 30 min |
| Support tickets per submission | < 0.15 | < 0.05 |
| Researcher NPS | ≥ 40 | ≥ 55 |
| Pipeline completion rate (accepted within queue) | ≥ 60% | ≥ 75% |
| Repeat usage (2nd manuscript within 6 mo) | ≥ 30% | ≥ 50% |
| Gross margin per submission | ≥ 60% | ≥ 70% |

---

## Eval tooling stack

```
evals/
  datasets/           # Golden + adversarial test cases
  runners/
    srs-eval.ts       # Submission Readiness Score batch runner
    extraction-eval.ts
    citation-eval.ts
    portal-regression/  # Playwright eval specs
  rubrics/
    medical-rct.json    # CONSORT 23 items
    medical-observational.json  # STROBE 22 items
    medical-review.json # PRISMA 20 items
  reports/            # CI-generated eval reports
```

### CI integration

- **Every PR:** extraction eval + citation eval on golden set
- **Weekly:** full SRS eval + portal regression
- **Pre-release:** physician shadow review on 5 real cases

### Human eval loop

1. Physician flags AI error → logged as `eval_failure`
2. Weekly review of failures → prompt/recipe fix
3. Hermes `/learn` captures fix as skill update
4. Re-run eval → confirm improvement

---

## What we do NOT eval with AI (physician/human only)

- Scientific novelty and significance
- Statistical methodology appropriateness
- Clinical interpretation correctness
- Whether claims exceed evidence
- Authorship disputes

These are **out of scope** — documented in Terms of Service and physician SOP.

---

## Eval success criteria for launch

| Gate | Requirement |
|------|-------------|
| **Alpha** | SRS eval ≥ 80% accuracy on golden set; extraction ≥ 90% |
| **Beta** | 10 end-to-end submissions with physician; portal checkpoint ≥ 80% |
| **GA** | 50 submissions; NPS ≥ 40; SLA ≥ 90% on-time |

No public launch without passing **Beta** gate.
