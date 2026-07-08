# Agent Automation Stack

Multi-layer automation for the submission platform: **AI agents prepare at scale**, **browser agents pre-fill portals**, **physician approves and submits**. Speed without sacrificing medical quality or legal defensibility.

## Architecture overview

```mermaid
flowchart TB
    subgraph platform [PlatformCore]
        API[Next.js API]
        Queue[Inngest Job Queue]
        DB[(PostgreSQL)]
        Storage[S3 Files]
    end

    subgraph orchestration [HermesOrchestration]
        Gateway[Hermes Gateway]
        Kanban[Kanban Task Graph]
        Skills[Reusable Skills]
        LearnLoop[Learn from runs]
    end

    subgraph workers [SpecialistAgents]
        ExtractAgent[Extraction Agent]
        GuidelineAgent[Guideline Agent]
        FormatAgent[Formatting Agent]
        CitationAgent[Citation Verifier]
        PortalAgent[Portal Pre-fill Agent]
        StatusAgent[Status Monitor Agent]
    end

    subgraph browser [BrowserLayer]
        Playwright[Playwright Workers]
        OpenClaw[OpenClaw CDP Browser]
        CursorBrowser[Cursor IDE Browser MCP]
    end

    subgraph external [ExternalAPIs]
        Crossref[Crossref API]
        PubMed[NCBI E-utilities]
        ORCID[ORCID OAuth]
        ClinicalTrials[ClinicalTrials.gov]
        Context7[Context7 Docs MCP]
    end

    subgraph human [HumanLoop]
        Physician[Physician Review]
        FinalSubmit[Final Submit Click]
    end

    API --> Queue
    Queue --> Gateway
    Gateway --> Kanban
    Kanban --> ExtractAgent
    Kanban --> GuidelineAgent
    Kanban --> FormatAgent
    Kanban --> CitationAgent
    Kanban --> PortalAgent
    Kanban --> StatusAgent

    ExtractAgent --> Storage
    FormatAgent --> Storage
    PortalAgent --> Playwright
    PortalAgent --> OpenClaw
    GuidelineAgent --> OpenClaw

    CitationAgent --> Crossref
    CitationAgent --> PubMed
    ExtractAgent --> ORCID
    ExtractAgent --> ClinicalTrials

    PortalAgent --> Physician
    Physician --> FinalSubmit
    Skills --> LearnLoop
```

## Layer responsibilities

| Layer | Tool | Role | When to use |
|-------|------|------|-------------|
| **Orchestration** | Hermes Agent | Multi-agent Kanban, cron, skill learning, durable workflows | Long-running pipelines, parallel journal batches, rejection resubmit chains |
| **Deterministic automation** | Playwright | Recorded portal recipes, file upload, form fill, screenshot proof | Editorial Manager, ScholarOne — stable multi-step flows |
| **Adaptive browsing** | OpenClaw | CDP browser, accessibility snapshots, guideline crawling, MFA handoff | Unknown journal sites, UI changes, author guideline pages |
| **Dev / recipe authoring** | Cursor IDE Browser MCP | Interactive portal exploration, selector discovery, QA during build | Engineering only — not production submission |
| **Platform jobs** | Inngest | Webhook triggers, retries, step functions from Next.js | Bridge UI events → agent workers |
| **Human gate** | Physician console | Medical QA, ethics approval, final Submit | Every submission attempt |

## Hermes Agent — orchestration brain

[Hermes Agent](https://hermes-agent.ai/) (Nous Research) runs as a **self-hosted gateway** coordinating specialist workers.

### Why Hermes here

- **Kanban swarm**: parallel workers for N journals from one upload (format worker per journal)
- **Self-improving skills**: after a successful EM submission, `/learn` captures the recipe as a reusable skill
- **Cron**: poll journal portals for status changes; morning digest to physician queue
- **Durable state**: submissions survive restarts; audit trail per task card

### Kanban task graph (per manuscript)

```
ManuscriptUpload
  ├── card: extract_metadata        → Extraction Agent
  ├── card: verify_citations        → Citation Agent (depends: extract)
  ├── card: fetch_guidelines × N    → Guideline Agent (parallel)
  ├── card: format_package × N      → Format Agent (depends: guidelines)
  ├── card: medical_checklist       → Format Agent + CONSORT/STROBE rules
  ├── card: physician_review        → HUMAN (depends: all packages)
  ├── card: portal_prefill × N      → Portal Agent (depends: physician_approved)
  └── card: capture_confirmation    → HUMAN + Status Agent
```

### Hermes skills to ship

| Skill | Trigger | Output |
|-------|---------|--------|
| `manuscript-extract` | Upload complete | Structured JSON metadata |
| `journal-guideline-fetch` | Journal URL | Parsed rules JSON |
| `format-for-journal` | Package request | DOCX + cover letter + checklist |
| `verify-citations` | Pre-physician review | Pass/fail + DOI report |
| `em-portal-prefill` | Physician starts submit | Pre-filled EM session + screenshots |
| `scholarone-prefill` | Physician starts submit | Pre-filled S1 session |
| `rejection-resubmit` | Decision letter uploaded | Next journal package + diff |

Skills live in [`agents/hermes/skills/`](../agents/hermes/skills/).

## Playwright — deterministic portal automation

Playwright runs in **isolated worker containers** (one browser context per submission attempt).

### Portal adapters

```
agents/playwright/
  adapters/
    editorial-manager/
      login.spec.ts
      new-submission.spec.ts
      upload-files.spec.ts
      fill-metadata.spec.ts
      build-pdf.spec.ts
      recipes/           # per-journal selector overrides
    scholarone/
      ...
    native/
      mdpi/
      plos/
      frontiers/
  lib/
    credential-vault.ts
    screenshot-audit.ts
    human-checkpoint.ts  # pause before final Submit
```

### Human-in-the-loop checkpoint

Playwright **never clicks final Submit** in production. Flow:

1. Agent fills all fields, uploads files, builds PDF proof
2. Worker pauses at `await checkpoint('physician_final_submit')`
3. Physician reviews pre-filled portal in OpenClaw attached mode OR takes over session
4. Physician clicks Submit; agent captures confirmation ID + screenshot

### Reliability

- Versioned selectors per journal (`recipes/lancet-em.json`)
- DOM snapshot diff on failure → alert + Hermes skill update task
- Idempotent uploads (hash files before upload)

## OpenClaw — adaptive browser layer

[OpenClaw](https://openclawlab.com/en/docs/tools/browser/) complements Playwright where recipes break or for one-off journals.

### Three modes

| Mode | Profile | Use case |
|------|---------|----------|
| **Managed** | `openclaw` | Headless guideline crawling, isolated pre-fill sessions |
| **Attached** | `chrome` + relay | Physician's logged-in session; MFA already cleared |
| **Playwright skill** | OpenClaw Playwright API | Complex file uploads, dropdowns Playwright recipes miss |

### OpenClaw tasks

1. **Guideline crawler**: navigate journal "Instructions for Authors" → LLM parse → store rules
2. **Portal discovery**: detect EM vs ScholarOne vs native from submit URL
3. **Fallback pre-fill**: when Playwright recipe fails, OpenClaw agent completes remaining fields via accessibility snapshot
4. **Status polling**: read "Under Review" / "Decision Sent" from author dashboard

Config: [`agents/openclaw/config.yaml`](../agents/openclaw/config.yaml)

## MCP & plugin integrations

Integrate at platform level (Next.js API + agent workers):

### Data & infrastructure

| MCP / API | Purpose | Integration point |
|-----------|---------|-------------------|
| **Neon Postgres** | Database, branches for staging | Prisma + Neon MCP for migrations |
| **Prisma Local/Remote** | Schema, migrate, studio | Dev workflow |
| **Supabase Storage** | Manuscript file storage | Upload pipeline |
| **Vercel** | Deploy app + serverless agents | CI/CD |

### Research & verification APIs

| API | Purpose | Integration point |
|-----|---------|-------------------|
| **Crossref REST** | DOI metadata, citation verify | Citation Agent |
| **PubMed E-utilities** | PMID lookup, abstract fetch | Citation + medical QA |
| **ORCID OAuth** | Author affiliations, prefill | Researcher onboarding |
| **ClinicalTrials.gov API** | Trial registration verify | Medical checklist |
| **Retraction Watch** (CSV/API) | Retracted paper flag | Citation Agent |
| **Crossref / OpenAlex** | Journal metadata, ISSN | Journal registry |
| **Context7 MCP** | Live docs for Playwright, Prisma, Next.js | Dev agents only |

### Browser MCP (engineering)

| MCP | Purpose |
|-----|---------|
| **cursor-ide-browser** | Recipe authoring, portal QA during development |
| **OpenClaw browser tool** | Production adaptive automation |

## Agent ↔ platform contract

All agents communicate via the platform API:

```typescript
// POST /api/internal/agent-runs
{
  "manuscriptId": "uuid",
  "attemptId": "uuid",
  "agentType": "portal_prefill",
  "adapter": "editorial-manager",
  "checkpoint": "before_final_submit",
  "payload": { "metadata": {...}, "packageUrls": [...] }
}

// Agent callback: POST /api/internal/agent-runs/:id/complete
{
  "status": "checkpoint" | "completed" | "failed",
  "screenshots": ["s3://..."],
  "prefillState": {...},
  "confirmationId": null,
  "logs": [...]
}
```

## Throughput impact (with full agent stack)

| Step | Manual | AI only | AI + Playwright | AI + Playwright + Physician |
|------|--------|---------|-----------------|------------------------------|
| Extract metadata | 60 min | 2 min | 2 min | 2 min |
| Format 5 journals | 15 hr | 10 min | 10 min | 10 min |
| Citation verify | 45 min | 3 min | 3 min | 3 min |
| Portal data entry | 75 min × 5 | 75 min × 5 | **8 min × 5** (pre-fill) | **3 min × 5** (verify + submit) |
| Medical QA | 30 min | risky | 30 min auto-flag | **15 min** physician |
| **Total** | **~25 hr** | ~7 hr researcher | ~1 hr | **~45 min physician** |

One physician + agent stack: **15–20 submissions/day** vs Editage's 1–2.

## Security & compliance

- Agent workers run in **isolated VPC**; no manuscript data in agent logs
- Portal credentials: **encrypted vault** (Bitwarden-compatible; Hermes v0.15+ integration)
- Playwright/OpenClaw sessions: **recorded audit trail** (screenshots, not passwords)
- Hermes skills: **signed registry** before production deploy (enterprise path)
- Final Submit: **physician-only** — agents cannot bypass checkpoint

## Deployment topology

```
Vercel (Next.js UI + API)
  ↓ webhooks
Inngest (job orchestration)
  ↓
Agent Worker Pool (Railway/Fly.io)
  ├── Hermes Gateway (always-on)
  ├── Playwright workers (scale to zero)
  └── OpenClaw node (browser host)
  ↓
Neon PostgreSQL + Supabase Storage
```

## Implementation order

1. **Sprint 1**: Platform core + extraction (no agents yet)
2. **Sprint 2**: Playwright EM adapter + physician checkpoint UI
3. **Sprint 3**: Hermes Kanban orchestration + skills
4. **Sprint 4**: OpenClaw guideline crawler + fallback pre-fill
5. **Sprint 5**: Status monitor cron + rejection auto-pipeline

See [`submission_platform_vision` plan](../../.cursor/plans/submission_platform_vision_68c28bc4.plan.md) for full phased delivery.
