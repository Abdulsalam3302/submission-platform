# SubmitUntil — Submission Platform

**Upload once → AI + agents prepare → physician submits until accepted.**

## Quick start (60 seconds)

```bash
cd "/Users/abdulsalamaleid/Desktop/submission platform"
npm install
npx prisma db push && npm run db:seed
npm run dev
```

1. Open **http://localhost:3000**
2. Sign in: `researcher@demo.com` (Researcher)
3. Click **Try sample paper** → full pipeline loads instantly
4. Sign in as `physician@demo.com` → complete physician queue
5. Back as researcher → **Simulate rejection** → next journal auto-queues

## What improved (best-interest pass)

| Improvement | Why it matters |
|-------------|----------------|
| **Landing page** | Clear value prop for new visitors |
| **One-click sample demo** | See full flow without uploading |
| **Sequential pipeline** | Only 1 active journal at a time (ethical default) |
| **Rejection DNA + auto-advance** | Core promise: rejection → next journal in 1 click |
| **SRS breakdown chart** | Researchers see quality dimensions |
| **Auth middleware** | Protected routes + role checks |
| **Velocity stats** | Hours saved updates on submit/reject |

## Demo accounts

| Role | Email |
|------|-------|
| Researcher | `researcher@demo.com` |
| Physician | `physician@demo.com` |

## Full journey

```
Upload/sample → SRS + extraction → Build waterfall → Generate packages
  → Physician QA → Researcher approves proof → Physician submits
  → Rejection letter → Next journal queued automatically
```

## Commands

```bash
npm run dev          # Start app
npm run build        # Production build
npm run eval:srs     # Quality gate eval
npm run db:studio    # Database browser
```

## Production next (when you're ready)

1. Your real DOCX manuscript
2. Neon PostgreSQL (`provider = postgresql` in schema)
3. Target journal URLs for Playwright EM recipes
4. Vercel deploy + Stripe on `/pricing`

See [docs/FINAL_MASTER_PLAN.md](docs/FINAL_MASTER_PLAN.md)
