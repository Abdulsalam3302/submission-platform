# External API & MCP Integration Map

All integrations that accelerate extraction, verification, formatting, and portal automation.

## MCP servers (Cursor / agent dev environment)

| Server | Tools used | Production use |
|--------|-----------|----------------|
| **Neon Postgres** | `run_sql`, `create_branch`, `migrate` | Database provisioning, staging branches |
| **Prisma Local** | `migrate-dev`, `Prisma-Studio` | Schema development |
| **Prisma Remote** | Cloud schema sync | Team collaboration |
| **Supabase** | Storage, auth (optional) | File uploads, optional auth |
| **Vercel** | Deploy, env vars | App hosting |
| **Context7** | `query-docs` | Agent dev — Playwright/Next.js/Prisma docs |
| **Linear** | Issue tracking | Sprint / physician ops tickets |
| **cursor-ide-browser** | `browser_navigate`, `browser_snapshot`, CDP | Portal recipe authoring (dev only) |

## Research & scholarly APIs (production)

| API | Endpoint / SDK | Used by | Purpose |
|-----|---------------|---------|---------|
| **Crossref** | `https://api.crossref.org/works/{doi}` | Citation Agent | DOI metadata, verify references |
| **PubMed E-utilities** | `eutils.ncbi.nlm.nih.gov` | Citation + Extract Agent | PMID lookup, abstracts |
| **ORCID** | OAuth 2.0 + Public API | Researcher onboarding | Author affiliations, IDs |
| **ClinicalTrials.gov** | REST API v2 | Medical checklist | Trial registration verify |
| **OpenAlex** | `https://api.openalex.org` | Journal registry | ISSN, publisher, scope |
| **Retraction Watch** | Database download | Citation Agent | Flag retracted references |
| **Unpaywall** | `api.unpaywall.org` | Journal fit (optional) | OA availability |

## Publisher / portal (no public submit API)

| System | Integration approach | Agent tool |
|--------|---------------------|------------|
| **Editorial Manager** | Playwright recipes + OpenClaw fallback | `em-portal-prefill` skill |
| **ScholarOne** | Playwright recipes | `scholarone-prefill` skill (Phase 3) |
| **Wiley ReX** | Native portal Playwright | ReX adapter (Phase 3) |
| **MDPI / PLOS / Frontiers** | OpenClaw adaptive + learned skills | `native-portal-prefill` |

## Editorial Manager metadata API (publisher-side only)

Aries EM Web Services (`api.editorialmanager.com`) provides **read** access for publisher integrations — not third-party author submission. Useful long-term if we pursue publisher partnership; not MVP.

## Platform internal APIs (agent contract)

| Route | Method | Caller | Purpose |
|-------|--------|--------|---------|
| `/api/internal/manuscripts/:id` | GET | All agents | Fetch manuscript + metadata |
| `/api/internal/attempts/:id/package` | GET | Portal agents | Signed URLs for files |
| `/api/internal/agent-runs` | POST | Hermes / Inngest | Start agent run |
| `/api/internal/agent-runs/:id/complete` | POST | Agents | Report result |
| `/api/internal/agent-runs/:id/checkpoint` | POST | Playwright | Pause for physician |
| `/api/internal/credentials/:id` | GET | Portal agents | Decrypt vault ref (worker-only) |

## Environment variables

```bash
# Database
DATABASE_URL=                          # Neon connection string

# Storage
SUPABASE_URL=
SUPABASE_SERVICE_KEY=

# AI
OPENAI_API_KEY=
ANTHROPIC_API_KEY=

# Scholarly APIs (no key required for Crossref polite pool)
CROSSREF_MAILTO=                       # Polite pool contact
NCBI_API_KEY=                          # PubMed rate limits
ORCID_CLIENT_ID=
ORCID_CLIENT_SECRET=

# Agents
HERMES_GATEWAY_URL=
PLAYWRIGHT_WORKER_URL=
OPENCLAW_NODE_URL=
AGENT_WEBHOOK_SECRET=

# Auth
NEXTAUTH_URL=
NEXTAUTH_SECRET=

# Gmail (optional — editor outreach drafts + rejection monitoring stubs)
GMAIL_CLIENT_ID=
GMAIL_CLIENT_SECRET=
GMAIL_REDIRECT_URI=http://localhost:3000/api/integrations/gmail/callback
```

### Gmail OAuth stubs

| Route | Purpose |
|-------|---------|
| `GET /api/integrations/gmail` | Start OAuth (or return setup instructions) |
| `GET /api/integrations/gmail/callback` | OAuth callback stub |
| `GET /api/outreach?attemptId=` | Editor email draft + Gmail status |
| `GET /api/monitoring/rejections?manuscriptId=` | Decision-email monitoring stub |
```

## Rate limits & caching

| API | Limit | Strategy |
|-----|-------|----------|
| Crossref | 50 req/s polite | Cache DOI lookups 30 days |
| PubMed | 10 req/s (3 with key) | Batch efetch |
| OpenAlex | 100k req/day | Cache journal metadata |
| Portal agents | N/A | 1 concurrent session per attempt |

## Integration priority

1. **MVP**: Crossref + PubMed + ORCID + Neon + Supabase
2. **Phase 2**: Playwright EM + Inngest + agent-run API
3. **Phase 3**: Hermes gateway + OpenClaw + ClinicalTrials.gov
4. **Phase 4**: OpenAlex journal fit + status polling cron
