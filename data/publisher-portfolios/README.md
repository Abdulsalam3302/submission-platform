# Publisher portfolio maps for Cascade Router

When a manuscript is rejected with `scope_mismatch` or editor suggests transfer, route within publisher portfolio before external journal.

## Elsevier (RELX)

| From (flagship) | Cascade targets |
|-----------------|-----------------|
| The Lancet | eClinicalMedicine, Lancet Regional Health |
| Cell | iScience, Heliyon |
| Journal of Clinical Investigation (via Cell Press) | iScience |

Transfer mechanism: Editorial Manager transfer desk / editor invitation.

## Wiley

| From | Cascade targets |
|------|-----------------|
| High-impact specialty | Wiley Open Access portfolio journals |
| Journal with portable reviews | Check reviewer consent (Wiley policy) |

Transfer mechanism: ScholarOne transfer / Research Exchange.

## Springer Nature

| From | Cascade targets |
|------|-----------------|
| Nature-branded | Communications journals, Scientific Reports |
| BMC flagship | BMC series specialty journals |

Transfer mechanism: Editorial Manager / SN transfer system.

## Taylor & Francis

| From | Cascade targets |
|------|-----------------|
| T&F specialty | Related T&F society journals |

Transfer mechanism: ScholarOne / Submission Portal transfer.

## Detection rules (Rejection DNA → Cascade Router)

```yaml
trigger:
  rejection_type: scope_mismatch
  editor_sentiment: positive_on_methods  # "sound study", "well conducted"
  publisher_portfolio_match: true

action:
  suggest_cascade: true
  prefill_transfer: true
  physician_approval: required
  skip_external_pipeline: false  # still show external T2/T3 as backup
```

## Data sources

- Publisher journal lists: OpenAlex `host_organization`
- Transfer desk availability: manual curation + physician SOP per journal
- Review portability: journal policy flags (Wiley/Nature often allow with consent)

Phase 3 implementation. See [COMPETITIVE_INTEGRATION.md](../COMPETITIVE_INTEGRATION.md).
