# VoteHub fixtures

Trimmed real responses from `GET https://api.votehub.com/polls?poll_type={type}`, recorded on
2026-11-04 around 17:00 UTC. A few races per file are kept (newest polls first), plus a
primary and an earlier matchup to test what the adapter leaves out; every field of the kept polls
is as the API returned it.

| File                                   | `poll_type`         | What                                                                             |
| -------------------------------------- | ------------------- | -------------------------------------------------------------------------------- |
| `polls-us-senator-trimmed.json`        | `us-senator`        | Michigan, Texas (incl. an early Cornyn matchup), Ohio special, Maine, TX primary |
| `polls-governor-trimmed.json`          | `governor`          | Michigan, Georgia, and a 2025 Virginia poll (another election)                   |
| `polls-us-representative-trimmed.json` | `us-representative` | AK-01 (at-large), PA-07, ME-02                                                   |

VoteHub licence: CC BY 4.0 (see `docs/DATA-SOURCES.md`). Re-record only when the API's shape
changes.
