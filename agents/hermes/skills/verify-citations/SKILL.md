# verify-citations

Verify all references in a manuscript against Crossref and PubMed. Flag retractions.

## Trigger

- After `manuscript-extract` completes
- Kanban card: `verify_citations`

## Inputs

- `manuscriptId`: UUID
- `references`: array from extraction output

## Tools

- Crossref REST API (`/works/{doi}`)
- PubMed E-utilities (`esearch`, `efetch`)
- Retraction Watch database (local cache, weekly sync)

## Outputs

```json
{
  "totalReferences": 42,
  "verified": 38,
  "unverified": 4,
  "retracted": 0,
  "issues": [
    { "index": 12, "doi": "10.xxxx", "issue": "doi_not_found" }
  ],
  "passThreshold": 0.8,
  "passed": true
}
```

## Verification

- Block physician review if `retracted > 0`
- Warn if `verified / total < 0.8`

## On success

- Update manuscript metadata
- Enqueue parallel `fetch_guidelines` cards for each journal in queue
