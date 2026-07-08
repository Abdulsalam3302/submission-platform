# em-portal-prefill

Pre-fill an Editorial Manager submission portal up to (but not including) final Submit.

## Trigger

- Physician clicks "Start portal assist" in submission console
- Kanban card: `portal_prefill` with `adapter: editorial-manager`

## Inputs

- `attemptId`: UUID
- `journalSubmitUrl`: EM site URL
- `credentials`: encrypted vault reference (researcher-owned account)
- `metadata`: extracted + physician-approved JSON
- `packageUrls`: { manuscript, coverLetter, supplementary, checklist }

## Tools

- Playwright adapter: `agents/playwright/adapters/editorial-manager/`
- OpenClaw fallback: `openclaw browser --browser-profile openclaw`
- Platform checkpoint API: pause before Submit

## Steps

1. Login to EM (or attach OpenClaw to physician session if MFA active)
2. Begin Submission → select article type
3. Upload files per journal file-type requirements
4. Fill metadata steps: title, abstract, authors, keywords, funding, ethics
5. Fill CRediT contributor roles
6. Answer custom journal questions from guideline rules JSON
7. Build PDF for Approval
8. **STOP** at checkpoint `physician_final_submit`
9. Capture screenshots of each step + PDF preview URL

## Outputs

```json
{
  "status": "checkpoint",
  "checkpoint": "physician_final_submit",
  "screenshots": ["s3://..."],
  "pdfPreviewUrl": "",
  "filledFields": { "count": 42, "skipped": [] },
  "durationMs": 0
}
```

## Physician handoff

Physician reviews PDF proof in portal, clicks Submit manually, then logs confirmation ID in platform.

## On failure

- If selector not found: escalate to OpenClaw adaptive mode
- If login fails: notify physician for live login
- Log failure → create Hermes skill update task with DOM snapshot

## Pitfalls (learned)

- EM "Build PDF" can take 60–120s — increase wait timeout
- Author order drag-and-drop differs by EM version — use recipe version tag
- Some journals require separate "Declarations" upload — check guideline JSON flag
