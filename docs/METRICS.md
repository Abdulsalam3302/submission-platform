# Metrics & Eval Loop

## Defined metrics (14)

| Metric | Target | Weight |
|--------|--------|--------|
| Title extraction accuracy | ≥95% | 1.2 |
| Author recall | ≥90% | 1.0 |
| Abstract extraction | 100% | 1.2 |
| DOI recall | ≥90% | 1.0 |
| Study type classification | ≥95% | 1.1 |
| Trial registration detection | 100% | 1.3 |
| Ethics statement detection | ≥95% | 1.2 |
| SRS gate correctness | ≥95% | 1.4 |
| SRS score calibration | ≥90% | 1.0 |
| Rejection DNA accuracy | ≥95% | 1.3 |
| Waterfall tier coverage (T1–T4) | 100% | 0.8 |
| Integrity critical checks | 100% | 1.2 |
| Sequential pipeline safety | 100% | 1.5 |
| End-to-end demo path | 100% | 1.5 |

## 5-cycle targets

| Cycle | Overall target | Result |
|-------|----------------|--------|
| 1 | 70% | **100%** |
| 2 | 80% | **100%** |
| 3 | 88% | **100%** |
| 4 | 93% | **100%** |
| 5 | 96% | **100%** |

## Improvements applied during the loop

1. **Abstract extraction** — structured abstracts (Background/Methods/Results) no longer truncated at first "Methods" label
2. **Author names** — strip `Dr.` / credentials cleanly (`Sarah Ahmed` not `. Sarah Ahmed`)
3. **SRS gates** — `formatReady` / `coverLetterReady` flags; FAST_TRACK when score ≥90
4. **Rejection DNA** — weighted multi-pattern scoring (6/6 fixtures)
5. **Waterfall** — always assigns T1→T4 when ≥4 journals; promotes high-IF to stretch
6. **Ethics** — systematic reviews don't require IRB; RCTs require trial registration

## Run

```bash
npm run eval:loop   # full 5-cycle suite
npm run eval:srs    # SRS golden check
npm run eval:all    # both
```

Reports land in `evals/reports/`.
