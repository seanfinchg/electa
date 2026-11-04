# civicAPI fixtures

Trimmed real responses from `GET https://civicapi.org/api/v2/race/{id}`, recorded on
2026-11-04 around 04:50 UTC (election night). Only the first few national candidates and a
handful of regions are kept; every field of the kept objects is as the API returned it.

| File                               | Race id | What                                                                                             |
| ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `race-87528-senate-trimmed.json`   | 87528   | "United States Senate" aggregate, regions keyed by state (`ga`)                                  |
| `race-87524-house-trimmed.json`    | 87524   | "United States House of Representatives" aggregate, regions keyed by district (`pa-07`, `wy-al`) |
| `race-87535-governor-trimmed.json` | 87535   | "United States Governors" aggregate, regions keyed by state (`az`); recorded 05:13 UTC           |

civicAPI licence: free for personal, non-commercial or commercial use with a link to
civicapi.org (see `docs/DATA-SOURCES.md`). Re-record only when the API's shape changes.
