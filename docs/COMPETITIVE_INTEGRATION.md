# Competitive Landscape & Integration Strategy

What exists in the market, what to **integrate** (not reinvent), and our **unique creative strategies** that nobody combines.

---

## Market map

```mermaid
quadrantChart
    title Submission Market Positioning
    x-axis Low Automation --> High Automation
    y-axis Author-side --> Publisher-side
    quadrant-1 Publisher AI screening
    quadrant-2 Author full pipeline
    quadrant-3 Human services
    quadrant-4 Author formatting only
    Editage: [0.35, 0.75]
    PaperPivot: [0.55, 0.85]
    ResearcherLife: [0.45, 0.80]
    CheckMyManuscript: [0.60, 0.82]
    Manusights: [0.65, 0.78]
    Publicator: [0.70, 0.25]
    EditorialPilot: [0.75, 0.20]
    OurPlatform: [0.85, 0.88]
```

**White space:** High automation + author-side + **actual portal submission** + **medical physician QA** + **pipeline until accepted**.

---

## Competitor feature matrix

| Feature | Editage | Paper Pivot | Researcher.Life | CheckMyManuscript | Manusights | **Us** |
|---------|---------|-------------|-----------------|-------------------|------------|--------|
| Journal finder | ✓ (43k) | ✓ | ✓ (43k) | — | ✓ Compass | **✓ + waterfall tiers** |
| Format to guidelines | Human | AI | Paperpal AI | — | — | **AI + physician** |
| Readiness score | — | Checklist | 30 checks | 80+ checks | MRL 0–100 | **SRS 0–100 + medical** |
| Citation verify | — | — | — | ✓ | ✓ | **✓ Crossref/PubMed** |
| CONSORT/STROBE | — | — | — | Partial | ✓ | **✓ + physician** |
| Portal submission | Human | ✗ | ✗ | ✗ | ✗ | **Physician + agent pre-fill** |
| Pipeline / waterfall | ✗ | ✗ | ✗ | ✗ | Partial | **✓ core UX** |
| Cascade / transfer desk | Advice | ✗ | ✗ | ✗ | ✗ | **✓ auto-router** |
| Rejection handler | Paid resubmit | Manual | — | — | Scan | **✓ one-click next** |
| Agent automation | ✗ | ✗ | ✗ | ✗ | ✗ | **Playwright+OpenClaw+Hermes** |
| Price/submission | $149 | $60 format | Subscription | Per check | Per scan | **$99–129 full** |

---

## Integrate (don't rebuild)

### APIs & data sources

| Source | Integrate as | Why build vs buy |
|--------|-------------|------------------|
| **OpenAlex** | Journal registry, scope matching | 250M+ works indexed; free |
| **Crossref** | Citation metadata, DOI verify | Industry standard |
| **PubMed / JANE logic** | Biomedical journal matching | Match abstract → PubMed journals |
| **ORCID OAuth** | Author prefill | Researchers already have it |
| **ClinicalTrials.gov** | Trial registration verify | Medical differentiator |
| **DOAJ / Scimago** | OA filter, quartile rank | Journal finder filters |
| **Retraction Watch** | Citation safety | Trust signal |

### SaaS patterns to adopt (not white-label)

| Pattern | From | Our implementation |
|---------|------|---------------------|
| **Journal Match Report** | Researcher.Life / Editage | Per-journal card: match %, similar papers, time-to-publish |
| **Multi-mode journal search** | Editage (abstract/manuscript/topic/ISSN) | All 4 modes in pipeline builder |
| **Pre-submission readiness report** | Paperpal / CheckMyManuscript | SRS radar chart in UX |
| **Tier verdict (stretch/realistic/safe)** | ScienceAI Scorer / Principia | Waterfall tier badges |
| **Transfer desk routing** | Enago cascade guide | Cascade Router (see below) |
| **Outcome-based pricing** | 2026 SaaS trend | Pay per pipeline completion option |
| **Publisher-neutral finder** | JournalGuide | Never lock to one publisher |

### Do NOT integrate (build proprietary)

- Physician QA workflow
- Portal pre-fill agents (Playwright recipes + Hermes skills)
- Pipeline orchestration UX
- Rejection DNA classifier
- Canonical manuscript model

---

## Unique creative strategies (our moat)

### 1. Submission Waterfall Engine

**Concept:** Every manuscript gets an auto-generated **tiered journal pipeline** — not a flat list.

| Tier | Label | Selection logic |
|------|-------|-----------------|
| **T1 Stretch** | "Reach" | High IF, scope match ≥ 70%, desk reject risk flagged |
| **T2 Primary** | "Best fit" | Highest scope match + acceptable IF + time-to-decision |
| **T3 Fallback** | "Solid" | Q2 specialist, high acceptance probability |
| **T4 Safety** | "Net" | Soundness journals (PLOS ONE style), fast decision |

**Source inspiration:** [Principia checklist](https://principi.ai/blog/2025/submission-strategy-checklist/), [Tholga tier portfolio](https://tholga.com/manuscript-preparation-journey-starts-before-writing-a-strategic-publication-guide/), [PubScholars waterfall](https://pubscholars.org/blog/does-impact-factor-affect-manuscript-acceptance-chances/).

**UX:** Drag-to-reorder pipeline; AI suggests tier placement; physician can override.

---

### 2. Cascade Router (publisher transfer desk intelligence)

**Concept:** When rejected within a publisher portfolio, **route via transfer desk before external journal**.

```
Rejection at Lancet (Elsevier)
  → AI reads decision letter
  → If "scope mismatch" + "sound methodology"
  → Suggest: Elsevier transfer to eClinicalMedicine (not external PLOS yet)
  → Pre-fill transfer form; physician approves
  → Reviews may port (Wiley/Nature policy-dependent)
```

**Why unique:** Enago advises manually; we **automate detection + pre-fill**.

**Data needed:** Publisher portfolio maps (Elsevier, Wiley, Springer, Taylor & Francis).

---

### 3. Rejection DNA Classifier

**Concept:** AI classifies every rejection letter into actionable types:

| Type | Signal | Next action |
|------|--------|-------------|
| `scope_mismatch` | "Better suited for..." | Cascade router OR next tier journal |
| `significance` | "Not sufficient novelty" | Move down tier; flag for revision |
| `methodology` | "Weak design", "underpowered" | Block next submit; researcher must revise |
| `formatting` | "Incomplete checklist" | Auto-fix + resubmit same journal |
| `ethics` | Missing declarations | Auto-fix package + resubmit |
| `post_review` | Reviewer comments | Revision workspace + physician resubmit |

**Why unique:** Competitors treat all rejections the same; we **branch the pipeline**.

---

### 4. Parallel Prep, Sequential Submit (ethical hybrid)

**Concept:** Prepare packages for all pipeline journals **in parallel** (AI/Hermes), but physician controls **submit timing** — one active submission at a time by default.

| Mode | Behavior |
|------|----------|
| **Standard (default)** | One active submission; next package ready instantly on rejection |
| **Cascade** | Transfer within publisher; may overlap with external queue pause |
| **Physician-approved parallel** | Explicit per-journal ethics sign-off (user's earlier choice) |

**Why unique:** Speed of parallel prep + ethics of sequential submit — best of both.

---

### 5. Submission Velocity Score (SVS)

**Concept:** Gamified metric for researchers — "You saved 47 hours vs DIY on this paper."

Display on dashboard:
- Hours saved (formatting + portal)
- Days faster to first submit
- Desk-reject risks eliminated
- Pipeline progress bar

**Why unique:** Makes ROI visible; drives word-of-mouth and retention.

---

### 6. Integrity Pre-Flight (6-check gate)

Before any submission, auto-run the checks editors' AI screening tools flag ([Manusights, 2026](https://manusights.com/blog/journals-using-ai-submission-screening)):

1. Citation hygiene (live DB verify)
2. Figure provenance (duplicate panel detection — Phase 2)
3. AI-use disclosure (journal policy match)
4. Ethics completeness (IRB, consent, COI consistent)
5. Claim-to-evidence calibration (abstract vs results)
6. Journal fit obvious (cover letter + scope alignment)

**Block submit if any check fails** — physician sees pass/fail dashboard.

---

### 7. Hermes Skill Compounding

Every successful portal run → `/learn` → reusable skill. Platform gets **faster and cheaper** over time.

| Month | Avg portal pre-fill time | Skill coverage |
|-------|--------------------------|----------------|
| 1 | 15 min | 5 journals |
| 3 | 10 min | 25 journals |
| 6 | 6 min | 50+ journals |
| 12 | 4 min | 100+ journals |

**Moat:** Competitors (Editage) don't compound automation.

---

### 8. Time-to-Acceptance Optimizer

Integrate **Time to Publish** and **Time to Accept** metrics (Researcher.Life style) into pipeline ranking:

```
Score = 0.4 × scope_match + 0.3 × (1/desk_reject_risk) + 0.2 × (1/time_to_decision) + 0.1 × IF_fit
```

Researchers choose optimization mode:
- **Fast track** — minimize time to decision
- **Impact** — maximize IF within fit band
- **Open access** — filter DOAJ, show APC budget

---

### 9. Pre-Submission Inquiry Agent (stretch journals)

For T1 stretch journals, optional AI-drafted **presubmission inquiry email** to editor:

> "We have a RCT on X (n=500). Would this be of interest to [Journal]?"

Physician reviews → send → wait for response → then full submit.

**Reduces wasted stretch submissions** where editor would desk-reject anyway.

---

### 10. Outcome-Based Pricing Tier

| Model | Price | When |
|-------|-------|------|
| **Per journal submit** | $99–129 | Single attempt |
| **Pipeline plan** | $399 (5 journals) | Upload until accepted |
| **Success fee** | $199 base + $99 on acceptance | Aligns with researcher ROI |
| **AI-only self-serve** | $49–79 | Format + SRS; researcher submits |

**2026 SaaS trend:** Outcome pricing builds trust ([BetterCloud, URLaunched 2026 guides](https://www.urlaunched.com/blog/building-a-saas-startup)).

---

## Integration architecture

```mermaid
flowchart TB
    subgraph external [ExternalIntegrations]
        OpenAlex[OpenAlex journal data]
        Crossref[Crossref citations]
        PubMed[PubMed JANE matching]
        ORCID[ORCID authors]
        CTgov[ClinicalTrials.gov]
        DOAJ[DOAJ OA filter]
    end

    subgraph core [PlatformCore]
        Waterfall[Waterfall Engine]
        SRS[Submission Readiness Score]
        RejectionDNA[Rejection DNA]
        CascadeRouter[Cascade Router]
        Pipeline[Pipeline Orchestrator]
    end

    subgraph agents [AgentLayer]
        Hermes[Hermes Kanban]
        Playwright[Playwright]
        OpenClaw[OpenClaw]
    end

    subgraph human [HumanLayer]
        Physician[Physician QA]
    end

    OpenAlex --> Waterfall
    PubMed --> Waterfall
    Crossref --> SRS
    CTgov --> SRS
    ORCID --> Pipeline

    Waterfall --> Pipeline
    SRS --> Physician
    Pipeline --> Hermes
    Hermes --> Playwright
    Hermes --> OpenClaw
    Playwright --> Physician

    RejectionDNA --> CascadeRouter
    CascadeRouter --> Pipeline
```

---

## Competitive positioning statement

> **"The only platform where you upload once, get a physician-verified submission pipeline with AI agents that pre-fill every journal portal, and submit until accepted — faster and cheaper than Editage, with medical-grade QA no formatting tool provides."**
