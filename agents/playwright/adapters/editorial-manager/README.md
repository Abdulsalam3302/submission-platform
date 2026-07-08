# Editorial Manager Playwright Adapter

Deterministic automation for Elsevier / Springer Nature / society journals on Editorial Manager.

## Flow

```
login → beginSubmission → selectArticleType → uploadFiles
  → fillMetadata → fillAuthors → fillCRediT → customQuestions
  → buildPdf → CHECKPOINT(physician_final_submit)
```

## Run locally

```bash
cd agents/playwright
pnpm install
pnpm exec playwright install chromium

# Dry run (stops before submit)
MANUSCRIPT_ID=xxx ATTEMPT_ID=xxx pnpm run em:prefill -- --dry-run

# With checkpoint pause for physician
MANUSCRIPT_ID=xxx ATTEMPT_ID=xxx pnpm run em:prefill
```

## Recipe registry

Per-journal selector overrides live in `recipes/`:

```json
{
  "journalId": "lancet-em",
  "emSiteCode": "LANCET",
  "articleTypes": ["Original Research"],
  "customQuestions": {
    "clinicalTrialRegistration": "#question_ct_reg",
    "dataSharingStatement": "#question_data_share"
  },
  "fileTypes": {
    "manuscript": "Main Document",
    "coverLetter": "Cover Letter",
    "supplementary": "Supplementary Material"
  },
  "selectorVersion": "2026.03",
  "lastVerified": "2026-07-01"
}
```

## Human checkpoint

`lib/human-checkpoint.ts` calls platform API:

```
POST /api/internal/agent-runs/:id/checkpoint
{ "stage": "physician_final_submit", "screenshots": [...] }
```

Playwright process blocks until physician marks complete or takes over via OpenClaw attached mode.

## Fallback

On `SelectorNotFoundError`, worker emits event to Hermes → OpenClaw adaptive agent completes remaining fields.
