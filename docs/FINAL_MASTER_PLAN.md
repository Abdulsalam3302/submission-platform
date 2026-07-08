# Final Master Plan — Pre-Implementation

**Status:** Approved for implementation. Do not write application code until Sprint 1 kickoff checklist is complete.

**One-line product:** Upload once → AI + agents prepare → physician submits until accepted.

---

## Document index

| Doc | Purpose |
|-----|---------|
| **This file** | Final consolidated plan, phases, architecture, kickoff |
| [BENEFITS_AND_ROI.md](BENEFITS_AND_ROI.md) | Problem validation, time/cost math |
| [UX_VISION.md](UX_VISION.md) | Researcher & physician experience |
| [EVAL_STRATEGY.md](EVAL_STRATEGY.md) | SRS scoring, agent evals, launch gates |
| [COMPETITIVE_INTEGRATION.md](COMPETITIVE_INTEGRATION.md) | SaaS landscape, unique strategies |
| [AGENT_AUTOMATION_STACK.md](AGENT_AUTOMATION_STACK.md) | Playwright, OpenClaw, Hermes |
| [INTEGRATIONS.md](INTEGRATIONS.md) | APIs, MCP, env vars |

---

## Problem → solution → proof

| | |
|--|--|
| **Problem** | Researchers spend ~14 hrs formatting + ~10 hrs portal work per journal attempt; median 2 attempts; $477 opportunity cost/paper ([PLOS ONE study](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0223116)) |
| **Solution** | Canonical manuscript + Waterfall pipeline + SRS eval + agent portal pre-fill + physician final submit |
| **Proof it works** | ~90% researcher time reduction; 48–72h turnaround; mechanical desk rejects → <2% |
| **What it won't do** | Guarantee peer review acceptance at top-tier journals |

---

## Product architecture (final)

```mermaid
flowchart TB
    subgraph researcher [ResearcherLayer]
        Upload[Upload once]
        PipelineUI[Waterfall pipeline UI]
        Approve[Approve PDF proof]
        Track[Track until accepted]
    end

    subgraph intelligence [IntelligenceLayer]
        Waterfall[Waterfall Engine]
        SRS[Submission Readiness Score]
        RejectionDNA[Rejection DNA Classifier]
        CascadeRouter[Cascade Router]
        JournalFinder[Journal Finder OpenAlex+JANE]
    end

    subgraph automation [AutomationLayer]
        Hermes[Hermes Kanban orchestrator]
        Extract[Extract agent]
        Format[Format agent × N journals]
        Citation[Citation verify agent]
        Playwright[Playwright portal pre-fill]
        OpenClaw[OpenClaw crawl + fallback]
    end

    subgraph human [HumanLayer]
        PhysicianQA[Physician medical QA]
        EthicsGate[Parallel ethics approval]
        FinalSubmit[Physician clicks Submit]
    end

    subgraph data [DataLayer]
        Neon[(Neon PostgreSQL)]
        Storage[Supabase Storage]
        APIs[Crossref PubMed ORCID OpenAlex]
    end

    Upload --> Extract
    Extract --> SRS
    SRS --> Waterfall
    Waterfall --> PipelineUI
    PipelineUI --> Format
    Format --> PhysicianQA
    PhysicianQA --> EthicsGate
    EthicsGate --> Approve
    Approve --> Playwright
    Playwright --> OpenClaw
    OpenClaw --> FinalSubmit
    FinalSubmit --> Track
    Track -->|rejection| RejectionDNA
    RejectionDNA --> CascadeRouter
    CascadeRouter --> Format

    Extract --> APIs
    Citation --> APIs
    JournalFinder --> APIs
    Format --> Storage
    Extract --> Neon
```

---

## Unique strategies (integrated)

| # | Strategy | Phase | Impact |
|---|----------|-------|--------|
| 1 | **Waterfall Engine** (T1–T4 tier pipeline) | 1 | Journal strategy built-in |
| 2 | **Submission Readiness Score (SRS)** | 1 | Quality gate before physician |
| 3 | **Parallel prep, sequential submit** | 1 | Speed + ethics default |
| 4 | **Physician + agent hybrid** | 2 | Legal, trusted, scalable |
| 5 | **Playwright + OpenClaw + Hermes** | 2–3 | Portal automation compound |
| 6 | **Rejection DNA classifier** | 3 | Smart next action |
| 7 | **Cascade Router** (transfer desk) | 3 | Faster within-publisher moves |
| 8 | **Integrity Pre-Flight (6 checks)** | 2 | Beat editor AI screening |
| 9 | **Submission Velocity Score** | 2 | Visible ROI for researchers |
| 10 | **Time-to-Acceptance Optimizer** | 3 | Rank pipeline by speed/IF/OA |
| 11 | **Hermes skill compounding** | 3+ | Moat that grows over time |
| 12 | **Outcome-based pricing option** | 4 | Business model flexibility |

Full detail: [COMPETITIVE_INTEGRATION.md](COMPETITIVE_INTEGRATION.md)

---

## Tech stack (final)

| Layer | Technology |
|-------|------------|
| **App** | Next.js 15, TypeScript, Tailwind, shadcn/ui |
| **DB** | PostgreSQL (Neon), Prisma ORM |
| **Auth** | Clerk or NextAuth + ORCID OAuth |
| **Storage** | Supabase Storage (manuscripts, packages, screenshots) |
| **Jobs** | Inngest (webhooks, step functions) |
| **AI** | OpenAI / Anthropic (structured outputs) |
| **Docs** | Pandoc, python-docx, GROBID (PDF) |
| **Orchestration** | Hermes Agent gateway + Kanban |
| **Portal automation** | Playwright workers |
| **Adaptive browser** | OpenClaw (CDP) |
| **APIs** | Crossref, PubMed, ORCID, OpenAlex, ClinicalTrials.gov, DOAJ |
| **Deploy** | Vercel (app) + Railway/Fly.io (agents) |
| **Evals** | Custom runners in `evals/` + Playwright regression |

---

## Data model (final entities)

```
User (researcher | physician | admin)
Manuscript (canonical record, study_type, SRS score)
Author, Affiliation (CRediT roles)
Journal (registry from OpenAlex + custom)
JournalPipeline (waterfall tiers T1–T4, mode: sequential | cascade | parallel_approved)
SubmissionAttempt (status machine, journal, tier)
SubmissionPackage (DOCX, cover letter, checklist, diff)
PhysicianReview (QA checklist, ethics approvals)
AgentRun (type, status, checkpoint, logs, screenshots)
SubmissionConfirmation (ID, screenshot, submitted_at)
RejectionRecord (DNA type, letter text, parsed action)
CascadeTransfer (publisher, from_journal, to_journal, review_portable)
AuditLog (immutable event stream)
PortalCredential (encrypted vault ref)
EvalResult (SRS breakdown, eval run ID)
```

Status machine for `SubmissionAttempt`:

```
draft → ai_formatting → srs_check → awaiting_physician_review
  → physician_approved → awaiting_researcher_proof → agent_prefilling
  → checkpoint → physician_submitting → submitted
  → rejected | accepted | transferred
```

---

## Implementation phases (final)

### Phase 0 — Foundation (Weeks 1–2)

**Goal:** Researcher can upload; AI extracts metadata; SRS v0 runs.

| Task | Deliverable |
|------|-------------|
| Scaffold Next.js + Prisma + Neon + Supabase | Running app |
| Dual-role auth (researcher, physician, admin) | Login flows |
| Upload wizard (DOCX/PDF) | File storage + version |
| Extraction pipeline | Structured JSON metadata |
| Citation verify (Crossref + PubMed) | Pass/fail report |
| SRS v0 (5 dimensions, no journal-specific yet) | Score + block/warn |
| Eval golden set (10 manuscripts) | `evals/datasets/` |
| ORCID OAuth (optional Sprint 1 stretch) | Author prefill |

**Exit gate:** Upload → extraction → SRS score on golden set ≥ 80% accuracy.

---

### Phase 1 — Intelligence + formatting (Weeks 3–5)

**Goal:** Waterfall pipeline + multi-journal packages from one upload.

| Task | Deliverable |
|------|-------------|
| OpenAlex journal registry + search | 40k+ journals |
| Journal Finder (abstract, manuscript, topic, ISSN modes) | Match reports |
| **Waterfall Engine** (T1–T4 tier suggestions) | Pipeline builder UI |
| OpenClaw guideline crawler | Rules JSON per journal URL |
| Format agent (per-journal DOCX + cover letter) | SubmissionPackage |
| Medical checklists (CONSORT/STROBE/PRISMA) | Auto-filled PDF |
| SRS v1 (journal-calibrated weights) | Radar chart in UI |
| Integrity Pre-Flight (6 checks) | Pass/fail dashboard |
| Parallel package generation (Hermes or Inngest fan-out) | N packages < 12 min |
| Researcher pipeline UI ([UX_VISION.md](UX_VISION.md)) | 5 core screens |

**Exit gate:** One upload → 5 journal packages in < 12 min; SRS eval pass; UX walkthrough with 2 researchers.

---

### Phase 2 — Physician ops + agent pre-fill (Weeks 6–8)

**Goal:** End-to-end submit to 1 EM journal + 1 ScholarOne journal.

| Task | Deliverable |
|------|-------------|
| Physician work queue + SLA dashboard | Ops console |
| Medical QA checklist UI | Sign-off flow |
| Parallel ethics approval panel | Audit logged |
| Researcher PDF proof approval | Side-by-side diff |
| Agent-run API (start/complete/checkpoint) | Internal routes |
| Playwright EM adapter v1 | Pre-fill to checkpoint |
| Physician submission console | Pre-filled session handoff |
| Confirmation capture + notification | Email + in-app |
| Submission Velocity Score (SVS) | Dashboard widget |
| Portal regression eval suite | Weekly CI |

**Exit gate:** 10 beta submissions; portal checkpoint ≥ 80%; physician time < 30 min; Beta eval gate ([EVAL_STRATEGY.md](EVAL_STRATEGY.md)).

---

### Phase 3 — Scale + intelligence (Weeks 9–12)

**Goal:** 10 publisher groups; rejection pipeline; cascade routing.

| Task | Deliverable |
|------|-------------|
| Hermes gateway + Kanban orchestration | Production agent ops |
| Hermes skills (extract, format, em-prefill, verify) | Skill library |
| ScholarOne Playwright adapter | Second portal family |
| OpenClaw fallback for broken recipes | Adaptive recovery |
| **Rejection DNA classifier** | 6-type branching |
| **Cascade Router** (Elsevier, Wiley, Springer maps) | Transfer desk assist |
| Rejection handler UX (one-click next journal) | Researcher flow |
| Time-to-Acceptance Optimizer modes | Fast / Impact / OA |
| Native portal skills (MDPI, PLOS, Frontiers) | 3 adapters |
| Status monitor cron (Hermes) | Daily digest |
| Publisher portfolio data (`data/publisher-portfolios/`) | Cascade maps |

**Exit gate:** 50 submissions; 10 publisher groups; physician < 25 min; GA eval gate.

---

### Phase 4 — Growth + moat (Weeks 13–16)

**Goal:** Business scale, compounding automation, institution ready.

| Task | Deliverable |
|------|-------------|
| Outcome-based pricing tier | Billing integration (Stripe) |
| Institution / lab plans (PI dashboard) | Multi-seat |
| Second physician onboarding | Ops playbook |
| Pre-submission inquiry agent (T1 stretch) | Optional workflow |
| Figure provenance check (Phase 2 integrity) | Duplicate panel detect |
| ORCID write-back | Submission activity |
| Public API (read-only status for institutions) | API docs |
| Signed Hermes skill registry | Governance |
| Publisher partnership outreach | Business development |

**Exit gate:** 100 submissions/month capacity; NPS ≥ 40; gross margin ≥ 65%.

---

## Sprint breakdown (implementation order)

| Sprint | Weeks | Focus | Ship |
|--------|-------|-------|------|
| **S0** | 0 | Kickoff checklist, eval datasets, test manuscript | Ready to code |
| **S1** | 1–2 | Phase 0 | Upload + extract + SRS v0 |
| **S2** | 3–4 | Phase 1a | Journal finder + waterfall + guideline crawl |
| **S3** | 5 | Phase 1b | Multi-journal format + researcher UX |
| **S4** | 6–7 | Phase 2a | Physician ops + agent-run API |
| **S5** | 8 | Phase 2b | Playwright EM + beta submissions |
| **S6** | 9–10 | Phase 3a | Hermes + ScholarOne + rejection DNA |
| **S7** | 11–12 | Phase 3b | Cascade router + 10 publishers |
| **S8** | 13–16 | Phase 4 | Billing, institutions, moat features |

---

## Repository structure (final)

```
submission-platform/
├── app/                      # Next.js App Router
│   ├── (researcher)/         # Dashboard, upload, pipeline, approve
│   ├── (physician)/          # Queue, review, submit console
│   ├── (admin)/              # Ops, evals, journal registry
│   └── api/
│       ├── manuscripts/
│       ├── pipelines/
│       ├── submissions/
│       └── internal/agent-runs/
├── packages/
│   ├── srs/                  # Submission Readiness Score engine
│   ├── waterfall/            # Tier pipeline logic
│   ├── rejection-dna/        # Classifier
│   ├── cascade-router/       # Publisher transfer maps
│   └── journal-finder/       # OpenAlex + JANE matching
├── agents/
│   ├── hermes/skills/
│   ├── playwright/adapters/
│   └── openclaw/
├── evals/
│   ├── datasets/
│   ├── runners/
│   └── rubrics/
├── prisma/schema.prisma
├── data/publisher-portfolios/
└── docs/                     # All planning docs
```

---

## Kickoff checklist (before Sprint 1 code)

### From you (founder)

- [ ] **1 real rejected medical manuscript** (DOCX preferred) for golden eval set
- [ ] **3–5 target journals** (URLs) for first portal recipes
- [ ] **Physician identity** — you or named reviewer for beta
- [ ] **Pricing decision** — per-journal vs pipeline vs outcome-based for launch
- [ ] **Default pipeline mode** — sequential (recommended) vs parallel-with-approval
- [ ] **Brand name** for the platform

### From engineering

- [ ] Neon project + connection string
- [ ] Supabase project + storage bucket
- [ ] Vercel project
- [ ] OpenAI/Anthropic API keys
- [ ] ORCID developer app (sandbox)
- [ ] Staging journal test accounts (EM + ScholarOne)

### Eval readiness

- [ ] 10 golden + 10 adversarial manuscripts in `evals/datasets/`
- [ ] 20 journal guideline URL → JSON pairs verified
- [ ] SRS rubrics for RCT, observational, systematic review
- [ ] CI pipeline for extraction + citation evals

---

## Success metrics (12-month targets)

| Category | Metric | Target |
|----------|--------|--------|
| **Researcher** | Active time per attempt | < 30 min |
| **Researcher** | Upload → first submit | < 48 hours |
| **Researcher** | NPS | ≥ 55 |
| **Quality** | SRS accuracy (golden set) | ≥ 90% |
| **Quality** | Mechanical desk reject rate | < 2% |
| **Agents** | Portal checkpoint success | ≥ 90% |
| **Ops** | Physician time per case | < 25 min |
| **Ops** | Submissions per physician per day | ≥ 15 |
| **Business** | Pipeline completion (accepted in queue) | ≥ 75% |
| **Business** | Gross margin | ≥ 70% |
| **Moat** | Journals with working recipes | 100+ |
| **Moat** | Hermes skill reuse rate | ≥ 50% |

---

## Risk register (final)

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Portal UI changes | High | Medium | OpenClaw fallback + Hermes learn + versioned recipes |
| Physician bottleneck | Medium | High | Agent pre-fill; hire #2 at 100 cases/mo |
| Overpromising acceptance | Medium | High | UX copy; SRS gates; honest marketing |
| Parallel submission ethics backlash | Low | High | Default sequential; physician approval required |
| AI citation hallucination | Medium | High | Crossref/PubMed verify; block on failure |
| Build scope creep | High | High | Phase gates; eval before feature |
| Predatory journal suggestions | Low | Medium | DOAJ/Scimago credibility filter |

---

## Pricing (final recommendation)

| Tier | Price | Includes |
|------|-------|----------|
| **AI Self-Serve** | $59/journal | Format + SRS + package; you submit |
| **Physician Submit** | $109/journal | AI + physician QA + portal submit |
| **Pipeline** | $379 | Up to 5 journals until accepted |
| **Success** | $179 + $79 on acceptance | Outcome-aligned option |

Target turnaround: **48 hours** to first submit; **24 hours** for pipeline resubmit after rejection.

---

## Go / no-go decision

| Criterion | Status |
|-----------|--------|
| Problem validated with data | ✅ |
| Unique positioning vs competitors | ✅ |
| Unit economics work | ✅ |
| Technical architecture defined | ✅ |
| Eval strategy defined | ✅ |
| UX vision defined | ✅ |
| Agent stack defined | ✅ |
| Kickoff inputs from founder | ⏳ Pending |
| Test manuscript + journals | ⏳ Pending |

**Recommendation: GO** — proceed to Sprint 1 when kickoff checklist complete.

---

## Next action

Say **"start Sprint 1"** when ready. Engineering will:

1. Initialize monorepo (`submission-platform/`)
2. Scaffold Next.js + Prisma + Neon + Supabase
3. Build upload + extraction + SRS v0
4. Seed eval golden dataset with your test manuscript

All planning docs remain the source of truth; implementation follows this plan phase-by-phase with eval gates at each exit.
