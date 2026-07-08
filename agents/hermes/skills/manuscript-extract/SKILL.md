# manuscript-extract

Extract structured metadata from an uploaded research manuscript (DOCX, PDF, or LaTeX).

## Trigger

- Manuscript upload completed
- Kanban card: `extract_metadata`

## Inputs

- `manuscriptId`: UUID
- `fileUrl`: S3 URL to source file
- `studyType`: optional hint (`rct`, `cohort`, `systematic_review`, `case_report`)

## Tools

- Platform API: `GET /api/internal/manuscripts/:id`
- File parser: Pandoc / python-docx / GROBID (PDF)
- PubMed API: author affiliation lookup
- ORCID API: author ID validation
- Crossref: reference DOI extraction

## Outputs

```json
{
  "title": "",
  "abstract": "",
  "keywords": [],
  "authors": [{ "name": "", "affiliations": [], "orcid": "", "creditRoles": [] }],
  "correspondingAuthor": {},
  "references": [{ "doi": "", "pmid": "", "raw": "" }],
  "declarations": {
    "funding": "",
    "conflicts": "",
    "ethicsApproval": "",
    "consent": "",
    "dataAvailability": "",
    "trialRegistration": ""
  },
  "sections": ["introduction", "methods", "results", "discussion"],
  "figures": 0,
  "tables": 0
}
```

## Verification

- All authors have at least one affiliation
- Abstract word count recorded
- ≥80% references have resolvable DOI or PMID
- Trial registration ID present if studyType is `rct`

## On success

- POST extracted JSON to platform
- Enqueue `verify_citations` card
- `/learn` if extraction required >5 tool calls (capture pitfalls)

## Pitfalls (learned)

- PDF two-column layouts break naive text extraction → prefer DOCX source
- Superscript affiliation numbers often mis-parsed → use GROBID for PDF
- Arabic author names: preserve diacritics in metadata
