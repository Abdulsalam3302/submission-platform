# SubmitUntil — Open-source submission platform

**Upload once → auto-detect study type → prepare packages → you approve → portal prep → final submit.**

MIT-licensed. No pricing, no physician dual-role — one researcher workflow.

## Quick start

```bash
cd "/Users/abdulsalamaleid/Desktop/submission platform"
npm install
npx prisma db push && npm run db:seed
npm run dev
```

1. Open **http://localhost:3000**
2. Sign in: `researcher@demo.com`
3. Click **Try sample paper** → pipeline + downloadable packages
4. **Approve package** → **Run portal pre-fill** → **Final submit**
5. Optionally **Simulate rejection** → next journal queues for approval

## Flow

```
Upload → extract + auto study type + SRS
  → Build MDPI/Springer/Wiley/Medknow pipeline
  → Generate packages (cover letter, EQUATOR, guidelines, format, supplementary)
  → Download files → Approve → Playwright stub pre-fill → Final submit
```

## Commands

```bash
npm run dev          # Start app
npm run build        # Production build
npm run eval:loop    # Quality metrics
npm run db:seed      # Demo user + journal registry
npm run db:studio    # Database browser
```

## Optional integrations

| Integration | Env vars | Status |
|-------------|----------|--------|
| Gmail outreach / rejection monitoring | `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REDIRECT_URI` | OAuth stubs |
| Supabase storage | `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Local `./uploads` by default |
| Neon Postgres | `DATABASE_URL` + schema provider | SQLite for local dev |
| Agent webhook | `AGENT_WEBHOOK_SECRET` | Playwright worker callback |
| AI extraction | `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Heuristics work without keys |

See [`.env.example`](.env.example) and [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

## License

MIT — see [LICENSE](LICENSE).
