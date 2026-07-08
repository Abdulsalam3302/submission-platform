# UX Vision: Superb Researcher & Physician Experience

Design principle: **The researcher uploads once and watches progress. The physician reviews quality, not paperwork.**

Every screen answers one question: *"What do I need to do right now?"*

---

## The researcher journey (5 screens, zero confusion)

### 1. Home — "What's happening with my papers?"

```
┌─────────────────────────────────────────────────────────────┐
│  My Submissions                                    [+ Upload] │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐    │
│  │  📄 Cardiac Outcomes in T2DM — RCT                  │    │
│  │  Status: ● Under review at BMJ Open                 │    │
│  │  Pipeline: BMJ Open → PLOS ONE → Frontiers (2 more) │    │
│  │  ████████░░░░ 1 of 3 submitted · Day 12 of review   │    │
│  │  Next action: None — we'll notify you              │    │
│  └─────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  📄 Meta-analysis of GLP-1 agonists                │    │
│  │  Status: ⚠ Action needed — approve PDF proof        │    │
│  │  Target: The Lancet · Ready in 2 hours              │    │
│  │  [Review & Approve →]                               │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

**UX rules:**
- One card per manuscript; never show raw statuses like `awaiting_physician_review`
- Always show **next action** or "None — we'll notify you"
- Pipeline visualization: where you are, what's queued, estimated timeline
- Color: green = on track, amber = needs you, red = issue

### 2. Upload — "Give us your paper once"

**3 steps, <5 minutes:**

```
Step 1: Drop files          Step 2: Confirm details      Step 3: Choose journals
┌──────────────────┐        ┌──────────────────┐         ┌──────────────────┐
│  Drag manuscript │   →    │  AI extracted:   │    →    │  Search or paste │
│  + supplementary │        │  ✓ Title         │         │  journal URLs    │
│  + figures       │        │  ✓ 6 authors     │         │                  │
│                  │        │  ✓ Abstract      │         │  Suggested fit:  │
│  DOCX PDF LaTeX  │        │  ✓ 42 references │         │  ★★★★ BMJ Open   │
│                  │        │  ⚠ Trial ID missing│         │  ★★★  PLOS ONE   │
│                  │        │    [Add now]       │         │  ★★   Lancet     │
└──────────────────┘        └──────────────────┘         └──────────────────┘
```

**UX rules:**
- AI extracts while user watches (progress, not blank wait)
- Flag gaps inline (missing trial registration) — fix once, applies everywhere
- Journal suggestions with **fit score + desk reject risk + APC estimate**
- Default: sequential pipeline (safest); parallel option with ethics notice

### 3. Pipeline — "Your path to acceptance"

Visual timeline, not a table:

```
Your submission pipeline — Cardiac Outcomes RCT

  ✅ Prepared          ✅ Submitted         ⏳ Review          ○ Queued
  ─────────────────────────────────────────────────────────────────
  Package ready        BMJ Open            Waiting             PLOS ONE
  Feb 12               Feb 14              ~4 weeks            Next if rejected
  Physician: Dr. A.    Conf #BMJ-2026-4521

  ○ Queued
  ─────────
  Frontiers in Endocrinology
  Ready to go instantly if needed
```

**UX rules:**
- Drag to reorder journal priority
- One-click "Move to next journal" on rejection
- Show physician name (trust)
- Estimated review times per journal

### 4. Approve — "Check the proof, not the portal"

When action needed, show side-by-side:

```
┌────────────────────────┬────────────────────────┐
│  Your original         │  Journal-ready (BMJ)   │
│  (read-only)           │  (what we submit)      │
│                        │                        │
│  Abstract: 298 words   │  Abstract: 250 words ✓ │
│  Refs: Vancouver       │  Refs: BMJ style ✓     │
│                        │                        │
│  [PDF proof preview]   │  Cover letter preview  │
│                        │  CONSORT checklist ✓   │
└────────────────────────┴────────────────────────┘

  [ ✓ Approve & submit to BMJ Open ]    [ Request changes ]
```

**UX rules:**
- Diff highlights what changed (word count, citation style, sections)
- PDF proof embedded — same view physician sees in portal
- One button to approve; no portal login for researcher
- "Request changes" opens chat with physician, not a ticket black hole

### 5. Rejection — "Don't start over"

```
┌─────────────────────────────────────────────────────────────┐
│  BMJ Open — Decision received                               │
│  Desk rejected · Scope mismatch (not methodology)           │
│                                                             │
│  Editor said: "Better suited for a specialty diabetes       │
│  journal rather than general medicine."                     │
│                                                             │
│  ✓ Good news: PLOS ONE package already prepared             │
│  ✓ Physician recommends: submit to PLOS ONE next            │
│  ✓ Estimated submit: within 48 hours                        │
│                                                             │
│  [ Submit to PLOS ONE now ]    [ Choose different journal ] │
└─────────────────────────────────────────────────────────────┘
```

**UX rules:**
- AI parses rejection letter → plain English summary
- Never make researcher re-upload or re-enter data
- Pre-prepared next package shown immediately
- Optional: upload reviewer comments for post-review rejections → revision suggestions

---

## The physician journey (efficiency-first)

### Work queue — "What needs me?"

```
┌─────────────────────────────────────────────────────────────┐
│  Physician Queue · 4 cases · SLA: 2 due today              │
├─────────────────────────────────────────────────────────────┤
│  🔴 DUE   Cardiac RCT → Lancet · Parallel approval needed  │
│           AI QA: 2 flags · Agent pre-fill ready            │
│           [ Open case ]                                     │
│  🟡 SOON  GLP-1 meta → PLOS ONE · Standard review          │
│  🟢 OK    Case report → BMJ Case Reports · Awaiting submit  │
└─────────────────────────────────────────────────────────────┘
```

### Review console — "AI did the work; I verify quality"

Split panel:
- **Left:** Manuscript + AI extraction + medical checklist (CONSORT auto-scored)
- **Right:** Generated package + agent pre-fill status + portal checklist

Physician actions (in order):
1. ✅ Medical QA checklist (one-click per item, flag issues)
2. ✅ Parallel ethics approval (if batch)
3. ✅ Request researcher PDF proof (one click)
4. ✅ Launch agent pre-fill → review portal session
5. ✅ Click Submit in portal → log confirmation

**Target: 25 minutes per case.**

---

## Integration UX (everything connected)

```mermaid
flowchart LR
    subgraph researcher [ResearcherSees]
        Upload[Upload once]
        Pipeline[Pipeline timeline]
        Approve[Approve proof]
        Track[Track until accepted]
    end

    subgraph hidden [HiddenButWorking]
        AI[AI formats N journals]
        Agents[Agents pre-fill portals]
        APIs[APIs verify citations]
    end

    subgraph physician [PhysicianSees]
        Queue[Smart queue]
        QA[Medical QA]
        Submit[Submit + confirm]
    end

    Upload --> AI
    AI --> Queue
    Queue --> QA
    QA --> Approve
    Approve --> Agents
    Agents --> Submit
    Submit --> Track
```

**Researcher never sees:** agents, Playwright, Hermes, portal forms, journal guidelines.
**Physician never sees:** raw AI prompts, agent logs (unless debugging).
**Both see:** one manuscript, one timeline, one source of truth.

---

## Notifications (right message, right time)

| Event | Channel | Message |
|-------|---------|---------|
| Packages ready | Email + in-app | "Your BMJ Open package is ready for physician review" |
| Action needed | Email + push | "Approve your PDF proof for Lancet submission" |
| Submitted | Email + in-app | "Submitted to BMJ Open · Confirmation #BMJ-2026-4521" |
| Decision received | Email + in-app | "BMJ Open decision · PLOS ONE ready to go" |
| Accepted | Email + in-app | "Accepted at PLOS ONE · Congratulations!" |

No spam. Only notify when researcher action needed or milestone reached.

---

## Mobile-friendly essentials

Researchers check status on phone; they don't format on phone.

- Dashboard + pipeline status: **mobile-first**
- PDF proof approval: **mobile-readable**
- Upload: **desktop recommended** (show gentle prompt)

---

## Trust & transparency UX

| Element | Why |
|---------|-----|
| Physician name + credentials on every case | Trust for medical papers |
| Audit trail visible to researcher | "Dr. A approved checklist at 14:32, submitted at 15:01" |
| AI confidence scores | "Citation verify: 38/42 confirmed (4 need your review)" |
| Cost preview before commit | "Pipeline plan: 3 journals · $399 · ~1 week to first submit" |
| Ethics acknowledgment for parallel | Clear checkbox + physician sign-off shown in timeline |

---

## What "super amazing" feels like

> *"I uploaded my paper on Monday. By Wednesday it was at BMJ Open. When they desk-rejected on Friday, PLOS ONE was submitted by Sunday. I spent 45 minutes total — mostly approving PDFs. I didn't open Editorial Manager once."*

That's the experience we're building.

---

## UX success metrics

| Metric | Target |
|--------|--------|
| Upload → first package ready | < 15 min |
| Researcher steps to first submission | ≤ 3 (upload, confirm, approve) |
| Time on platform per journal attempt | < 30 min |
| Support tickets per submission | < 0.1 |
| NPS (researcher) | ≥ 50 |
| Physician cases per day | ≥ 15 |
