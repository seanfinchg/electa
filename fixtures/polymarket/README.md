# Polymarket fixtures

Trimmed real responses from `GET https://gamma-api.polymarket.com/events?id={id}`, recorded on
2026-12-18 around 16:00 UTC, one file per event in `src/lib/sources/polymarket/events.ts`.

Trimming: event and market fields Electa doesn't read are removed; each event keeps up to ten
open markets (highest price first) and two placeholder markets, in the source's order. Every
kept value is as the API returned it.

| File                 | Event                                           |
| -------------------- | ----------------------------------------------- |
| `event-31552.json`   | Presidential Election Winner 2028               |
| `event-33228.json`   | Which party wins 2028 US Presidential Election? |
| `event-30829.json`   | Democratic Presidential Nominee 2028            |
| `event-31875.json`   | Republican Presidential Nominee 2028            |
| `event-1284996.json` | Which party will win the Senate in 2028?        |
| `event-1278678.json` | Which party will win the House in 2028?         |
| `event-798143.json`  | Kentucky Governor Election Winner (2027)        |
| `event-1360224.json` | 2027 Louisiana Governor Election Winner         |
| `event-1360165.json` | 2027 Mississippi Governor Election Winner       |

`prices-history-senate-2028-{dem,rep}.json`: untrimmed responses from
`GET https://data-api.polymarket.com/v2/prices-history?token_id={yes token}&interval=max&bucket_seconds=86400`
for the two outcomes of event 1284996, recorded on 2026-12-18.

Terms: see `docs/DATA-SOURCES.md` and D-34. Re-record only when the API's shape changes.
