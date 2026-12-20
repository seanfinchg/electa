# MEDSL fixtures

Rows copied unchanged from MIT Election Data and Science Lab files on Harvard Dataverse,
downloaded 2026-11-04 by `scripts/build-history.ts`. Licence: CC0 1.0.

| File                    | Dataset (version, file id)                                        | Rows kept                                                                                                                                                                                                                                                                                   |
| ----------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `senate-trimmed.csv`    | U.S. Senate statewide 1976–2024 (8.0, 13887039)                   | GA 1992 (first round and runoff), GA 2000 special, LA 1978, NY 1980 (fusion), MT 2006                                                                                                                                                                                                       |
| `president-trimmed.csv` | U.S. President 1976–2024 (10.1, 13887042, downloaded 2026-12-18)  | DC 2020 (every row flagged write-in), DC 2024 (over- and undervotes), PA 2024, UT 2016                                                                                                                                                                                                      |
| `house-trimmed.csv`     | U.S. House 1976–2022 (12.0, 7236183, via TidyTuesday, 2026-12-19) | TX 1996 (all-candidate rounds, a runoff), LA 2002 (round and runoff), LA 1976 and 1990, MN 1990 and 1992 (DFL, Independent-Republican), MT 1990–2006 (two seats, then at-large), NY 1980 (fusion), FL 1976 (placeholder); a second district for each state and year, so none looks at-large |

`house-trimmed.csv` comes from TidyTuesday's copy of the MEDSL file (commit 5fd0059, CC0 1.0),
because Dataverse asks for a guestbook form before download; its rows are unchanged.

Re-record only when MEDSL publishes a new version with a changed layout.
