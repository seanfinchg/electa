# Roadmap

One row per work item. IDs are permanent (`E-<n>`, never reused). Status: `idea` (needs Sean or
more definition), `ready` (autopilot may take it), `in-progress`, `blocked` (see ATTENTION),
`done`. Priority P1 (next) → P3 (later). `deps` lists items that must be `done` first.

Each `ready` item needs acceptance criteria below the table, so it can be built and checked
without asking anyone.

| ID   | Status      | Priority | Title                                                                    | Deps      |
| ---- | ----------- | -------- | ------------------------------------------------------------------------ | --------- |
| E-0  | done        | P1       | Workflow harness: hooks, CI, skills, harness tasks, docs                 |           |
| E-1  | done        | P1       | App scaffold: Next.js 16, MUI + Tailwind v4 tokens, layout shell         | E-0       |
| E-2  | done        | P1       | Source adapter framework: typed fetch, zod, cache, fixtures              | E-1       |
| E-3  | done        | P1       | US map component: states and districts, accessible SVG                   | E-1       |
| E-4  | done        | P1       | 2026 race model and race list (Senate, governor, House)                  | E-2       |
| E-5  | done        | P1       | Called-races map: Senate and governor, with who called each race         | E-3, E-4  |
| E-6  | done        | P1       | Called-races map: House by district, with balance-of-power bar           | E-5       |
| E-7  | done        | P2       | Race pages: candidates, results, call status, sources                    | E-4       |
| E-8  | done        | P2       | Vote info: per-state official links, deadlines, polling-place lookup     | E-2       |
| E-9  | done        | P2       | Polls: latest polls by race with pollster details                        | E-4       |
| E-10 | idea        | P3       | News aggregation from outlet feeds                                       | E-2       |
| E-11 | idea        | P3       | Officials: who represents me                                             | E-2       |
| E-12 | idea        | P3       | Build-your-own map scenarios (saved in the browser)                      | E-5       |
| E-13 | done        | P1       | Code quality: stricter lint gates, dead-code and style-rule checks       | E-0       |
| E-14 | idea        | P1       | Outlet calls: which outlets (AP, networks, DDHQ) called each race        | E-4       |
| E-15 | done        | P2       | Race history: past results for every seat (MEDSL, CC0)                   | E-4       |
| E-17 | ready       | P1       | Product scope in the harness: vision, epics, long-run autopilot          | E-0       |
| E-18 | done        | P1       | Election-night dashboard: chamber bars, calls feed, closest races        | E-6       |
| E-19 | done        | P1       | Race results depth: counted, remaining, expected %, lead size, changes   | E-6       |
| E-20 | in-progress | P1       | Results history store: snapshot every refresh to chart the count         | E-4       |
| E-21 | ready       | P1       | County-level results and maps (live where sources allow, history)        | E-6       |
| E-22 | done        | P1       | Presidential results by state and county, every election with data       | E-15      |
| E-23 | done        | P1       | Shift views: swing maps, trends per state/county/district, turnout       | E-15      |
| E-24 | done        | P2       | Polls over time per race; averages (source or published method)          | E-9       |
| E-25 | idea        | P2       | Forecasts and ratings over time (sources whose terms allow it)           | E-9       |
| E-26 | ready       | P2       | Poll-closing schedule and races-to-watch on election night               | E-18      |
| E-27 | ready       | P2       | Primaries, specials and runoffs                                          | E-4       |
| E-28 | idea        | P2       | State legislatures and ballot measures                                   | E-4       |
| E-29 | idea        | P3       | Officials, campaign finance, news, calendar                              | E-2       |
| E-30 | done        | P2       | Link to CivicDuty where relevant                                         | E-8       |
| E-31 | done        | P1       | Distinct visual identity: wordmark, type, palette, data-viz, icons       | E-18      |
| E-32 | done        | P2       | UI polish after stacking: MUI focus, toggle tokens, cross-links          | E-31      |
| E-33 | done        | P2       | State pages: seats, delegation, past results and voting per state        | E-15, E-8 |
| E-34 | done        | P2       | Seats that changed party, per election                                   | E-23      |
| E-50 | done        | P2       | Release version, commit and source link in the footer; /version.json     | E-1       |
| E-51 | done        | P2       | robots.txt and sitemap.xml listing every public page (issue #21)         |           |
| E-52 | done        | P3       | Canonical URL on every page; share images for home and races (#22)       | E-51      |
| E-56 | done        | P1       | VoteHub moved to polling.votehub.com: repoint polls, read every page     | E-9       |
| E-53 | done        | P1       | Last good copy of each live source, shown with its date when it fails    | E-56      |
| E-54 | review      | P1       | Saved copies that outlive a server: Netlify Blobs and a VoteHub snapshot | E-53      |
| E-45 | done        | P1       | Prediction markets: terms check per market, decisions recorded           | E-2       |
| E-46 | done        | P1       | Polymarket adapter and reviewed market-to-contest mapping                | E-45      |
| E-47 | done        | P1       | /markets hub: "markets, not polls", side by side, credited               | E-46      |
| E-48 | done        | P2       | Market price-over-time chart (where the API gives history)               | E-47      |
| E-49 | idea        | P2       | Market sections on 2027/2028 race pages; election-night rule             | E-47      |
| E-35 | done        | P1       | 2027 and 2028 elections: every contest, dates, sources, year hub         | E-4       |
| E-36 | done        | P1       | 2028 electoral-college map: 270 to win, Maine and Nebraska districts     | E-35      |
| E-37 | in-progress | P1       | Primary calendar: 2028 presidential contests, 2027–28 state primaries    | E-35      |
| E-38 | idea        | P2       | Official candidate lists for 2027–28 races once states publish them      | E-35      |
| E-39 | in-progress | P2       | Full results history: every past US election, all four offices           | E-15      |
| E-44 | in-progress | P2       | Past polls: every earlier election's polls up to its Election Day        | E-24      |
| E-40 | done        | P2       | Polls hub: every race with recent polls, sortable                        | E-24      |
| E-41 | ready       | P2       | National polls: generic ballot and presidential approval                 | E-24      |
| E-42 | ready       | P2       | 2028 presidential polls (general and primary, national and by state)     | E-35      |
| E-43 | idea        | P3       | Published averages from other sources (where terms allow)                | E-24      |
| E-55 | done        | P3       | Phone nav landmarks named apart: "Primary" and "Sections" (issue #30)    | E-1       |

## Acceptance criteria

### E-0 Workflow harness

- `pnpm check` green; guard, content policy, commit-msg and PR-body checks tested.
- `harness tasks -p electa` lists the tasks; `harness run electa:check --dry-run` passes.
- CI workflows lint clean with actionlint.

### E-1 App scaffold

- Next.js 16 App Router, TypeScript strict as configured, `pnpm dev`/`build`/`start` work.
- MUI with Tailwind v4 per D-9: one token file (CSS variables) feeds both; MUI in a lower CSS
  layer; light and dark follow the system with a toggle; party colour tokens exist.
- Layout shell: app bar with Electa wordmark, primary nav (Map, Races, Vote, Polls), footer with
  sources link; phone-first, bottom nav under 720px.
- Validated env config (zod), logger, error and not-found pages.
- Vitest covers logic; Playwright smoke test opens `/` at phone and desktop width.
- Dockerfile (multi-stage, node 24.22.2, standalone output); `check-versions` sees it.

### E-2 Source adapter framework

- `fetchSource` helper: User-Agent, timeout, retry with backoff on 429/503 honouring
  `Retry-After`, zod parse, returns a typed `SourceResult<T>` (`ok` with data, `asOf` and
  `source`, or `unavailable` with a reason). Never throws to the page.
- Per-call cache policy (Next fetch `revalidate`), written next to each fetch.
- A `SourceBadge` component showing source name, link and "as of" time.
- Tests on fixtures; no network.

### E-3 US map component

- SVG map from public-domain Census-derived TopoJSON (us-atlas or equivalent), Albers USA
  projection, states with AK/HI insets; district layer when district geometry is supplied.
- Each shape: fill from a token, pattern overlay option for non-colour encoding, keyboard
  focusable, accessible name ("Pennsylvania: called, Republican"), tooltip/popover on hover,
  focus and tap.
- A text table alternative of the same data next to or under the map.
- Renders server-side; interactive parts are a small client component. No layout shift.

### E-4 2026 race model and race list

- Domain types: `Election`, `Race` (office, state, district, special flag), `Candidate`,
  `RaceStatus` (`no-race` | `not-called` | `called` with winner, caller, calledAt | `runoff`).
- Adapter(s) for the race list and calls from the sources in `docs/DATA-SOURCES.md`, with
  fixtures, mapped into the domain types.

### E-5 Called-races map (Senate and governor)

- `/map` shows a toggle between Senate and Governor for 2026.
- Each state is coloured by status: called (party of winner), not yet called, no race this
  cycle; specials shown distinctly. Legend with counts.
- Every called race says who called it and when; the map shows its sources and "as of" time.
- Updates without reloading the page while results are coming in (polling the server route on
  a short interval), with an honest "updated N min ago".
- Seat tally: seats held + won so far per party, seats still uncalled, majority line.
- Works at phone width; text table alternative; tests for status → colour/label logic.

### E-6 Called-races map (House)

- District map using the boundaries in effect for 2026 (mid-decade redistricting included),
  with the same status colouring, caller and "as of".
- Balance-of-power bar (218 for a majority) with called and uncalled seats.
- Zoom to a state; a list view for small districts.

### E-7 Race pages

- `/races/[id]`: candidates (sorted by the stated rule), votes and share where reported, %
  of expected vote, call status with caller, sources.

### E-8 Vote info

- `/vote`: pick a state (or ZIP) → official registration, polling place, ID and deadline links
  from a per-state dataset sourced from official sites; polling-place lookup via an official API
  when a key is configured, otherwise the official state link.

### E-9 Polls

- Latest polls per race with pollster, dates, sample size, population and MoE; sources credited.
  No average unless the source publishes one (then name it).

### E-24 Polls over time and Electa's average

- Race page: Electa's own average (D-40) with its method on the page, a line on the polls-over-time
  chart, and filters by population and pollster that change only the marks and the list.
- Pure functions in `src/lib/polls/average.ts` with tests; no average below the minimum.

### E-40 Polls hub

- `/polls` lists every race with polls across offices, sortable by most recent poll or most
  polls, each with its latest poll and Electa's average when there is one. One election for now;
  past cycles join as their poll data arrives (polls are already keyed by election).

### E-41 National polls

- Generic ballot and presidential approval from VoteHub (`poll_type=generic-ballot`, `approval`,
  CC BY 4.0), each poll listed with its details, chart and Electa's average. VoteHub's API returned
  database errors on 2026-12-17 and 18, so no real fixture could be recorded yet; retry.

### E-42 2028 presidential polls

- Presidential general (national and by state) and primary polls for 2028. Needs the 2028
  election in `src/lib/elections.ts` (E-35) and a VoteHub poll type for president, unconfirmed
  while the API is down.

### E-43 Published averages

- Show averages other sources publish, credited, only where their terms allow. FiveThirtyEight's
  CC BY 4.0 archive covers historical averages only (DATA-SOURCES). Nothing usable for the current
  cycle: VoteHub's API has no averages endpoint; RealClearPolling and Silver Bulletin terms are
  unverified (403), so they aren't scraped.

### E-6 House map (done with the interactive map rework)

- All 435 districts (TIGER2026 cd120; Missouri cd119), zoom into a state, state borders on top.
- Shared interactive map for all three offices: cursor tooltip, click for the full race, legend
  highlight, keyboard access, filterable and searchable race list.

### E-13 Code quality

- Lint warnings fail the build; dead code, unused exports and unused dependencies fail (`knip`).
- The styling rules are checked mechanically (no `sx`, `styled()`, inline styles, palette colours
  or arbitrary values) by a script in `pnpm check`.

### E-14 Outlet calls

- Per race and outlet: winner, called/posted time, link to the outlet's own post. Sources: the
  outlets' verified Bluesky accounts (docs/memory/topics/outlet-calls-research.md) plus civicAPI.
  DDHQ calls (structured template, real call time) publish automatically; free-form posts (NBC,
  CNN, CBS, AP) are parsed with high-confidence patterns only and queued for review otherwise
  (A-8). Label: "Calls as posted by each outlet on Bluesky; ABC and Fox not available".
- Links only (no third-party embed script) until A-8 decides.

### E-15 Race history

- `/races/<seat>` history: past winners and margins for every House seat, Senate class and
  governorship, from MIT Election Data + Science Lab (CC0), with the source on screen. House
  reaches back to 1976 since E-39 (D-44).
- Note: district lines change; history is shown per district number with the plan year.
- Shipped at `/races/history/<seat>` (`/races/[id]` is E-7's): Senate 1976–2024 (MEDSL to 2004,
  then Cha–Kuriwaki–Snyder, CC0), House and governor 2006–2024 (Cha–Kuriwaki–Snyder; MEDSL's
  House file is gated, D-29). House history is split by the census whose lines were used;
  mid-decade redraws aren't in the data and are said so on the page.

### E-18 Election-night dashboard

- `/` on election nights (and `/live` always): chamber control bars for House, Senate,
  governors; a feed of calls as they happen with outlet and time; closest uncalled races; races to
  watch; live indicator. Each tile links to its race. Shipped: bars, feed, closest races, live light; races to watch moved to E-26.

### E-19 Race results depth

- Per race: votes counted, estimated total and remaining votes and % of expected vote (when a
  source provides the expected-vote estimate; method stated), vote share, lead in votes and
  points, leader changes during the count, comparison with the previous election.

### E-20 Results history store

- Every refresh stores a compact snapshot per race (counted, shares, call status) so pages can
  chart how the count and lead moved, and the dashboard can show "new since you looked".
- Storage decision needed when it outgrows files (D-21 provisional: JSON snapshots on disk).
- Landed with E-19: the per-race snapshot store (`src/lib/results-history/`, `ELECTA_DATA_DIR`)
  and the race page's count chart. Still to do: "new since you looked" and first-seen call
  times on `/live` (the call index is recorded but not shown yet).
- The count charts fit a 390px phone: they sit in one column that can shrink below the chart's
  width, so the race page no longer scrolls sideways; two columns from `lg` as before.

### E-21 to E-23 History and shifts

- Every election with data, at the finest level available (county, district), with swing and
  trend views. Sources: MEDSL (CC0) first; others only with compatible licences.
- E-22 shipped (D-39): `/president/<year>` (1976–2024) with the national popular vote (sum of
  states), a state map and table, and `/president/state/<st>` for each state's history, from
  MEDSL's U.S. President file (CC0). County results not built: MEDSL's county file needs a
  guestbook form (like its House file, D-29). Electoral votes aren't derived (ME/NE districts,
  faithless electors); the page links the National Archives count. County presidential
  results move to E-21, blocked until MEDSL's county file can be read without the guestbook
  form (or another CC0/public-domain county source is found).
- E-23 shipped (D-33): `/shifts/<office>/<year>` for Senate (1982–2024), governor and House
  (2008–2024), from the E-15 files: margin and shift per seat, a state map for Senate and
  governor, a text table, seats-moved counts and the median shift, method on the page. Not
  yet: county-level shifts and turnout trends (need E-21/E-22 data), a past-lines House map.

### E-31 Distinct visual identity

- An original wordmark (SVG) and favicon/app icons; a type pairing loaded with `next/font`;
  a refined neutral brand palette that never reads as partisan; spacing, radius and elevation
  scales; data-viz tokens (map strokes, bars, axes). All in `src/theme/tokens.css`.
- Applied to the shell (header, nav, footer), home, the maps and `/live` without changing data
  logic. Light and dark both first-class; WCAG AA contrast tested; visible focus; the live
  pulse respects reduced motion.
- `docs/brand.md` documents the identity; font and asset licences recorded.

### E-32 UI polish after stacking

From the ui-reviewer pass over the stacked E-7/E-8/E-9/E-15/E-31 branches (2026-11-04).

- MUI controls (desktop nav, theme toggle, toggle groups) show the `--electa-focus` outline on
  `.Mui-focusVisible`, like plain links (`src/theme/theme.ts`).
- Toggle groups use tokens in both themes: unselected `muted`, selected `ink` on `accent-soft`;
  toggles that are links are plain links with `aria-current`, each reachable by Tab.
- The race page links to the seat's past results and its polls; the past-results page has a
  back link and a `kicker` label.
- Past-results party names display like the race pages ("Democratic"), keeping the source value
  only where it adds meaning; district poll cards show each candidate's party, or say it isn't
  given.
- Race page live bar says "Updated" once; unconfirmed vote links carry a visible tag.
- Shipped: the focus outline and toggle colours live in `src/theme/theme.ts`; `TabLinks` is a
  list of plain links; `RaceLinks` carries the seat links on race and past-results pages (the
  polls link falls back to the office's polls when VoteHub has none for the race). VoteHub gives
  no candidate parties, so poll cards say the party isn't given rather than guess.

### E-33 State pages

- `/states` and `/states/<st>`: each Senate seat (by class), the governorship and every House
  district with the winner and lead at the last election in the history data, the House
  delegation by party, links to every seat's past results, how to vote, results and shifts.
- Credits the datasets used; a failed history file says so instead of showing a blank.
- Linked from the home page and every seat history page; `/vote` shares the state grid.

### E-34 Seats that changed party

- Each `/shifts/<office>/<year>` page lists the seats whose winning party differs from the
  previous regular election, compared the same way as the shifts (D-33): counts by direction,
  most first, and each seat linked to its history. House districts on new census lines don't
  count as changing hands.

### E-54 Saved copies that outlive a server

- Two options for Sean to review, one commit each, so either can be dropped: Netlify Blobs as a
  durable second layer behind memory (D-47), and a committed VoteHub snapshot with personal
  social-media links removed (D-48).
- Read order when a source fails: memory, then Blobs, then the committed snapshot. If Blobs is
  missing or down, pages behave as with memory only.
- Polymarket stays in memory only (D-34 personal licence); Google Civic lookups are never copied.

### E-53 Last good copies

- Each live read (VoteHub, civicAPI, Polymarket) keeps its last good copy in memory; when the
  source fails, the section shows that copy and its own date, marked as a saved copy.
- Memory only for now. A committed VoteHub copy (CC BY 4.0 allows it) waits on Sean: some
  release links are personal social accounts, which the personal-data gate blocks.
- Google Civic lookups are never copied.

### E-56 VoteHub's new API host

- `api.votehub.com/polls` answers 410 Gone ("relocated to polling.votehub.com") since December
  2026, so every 2026 poll page showed "source unavailable".
- The adapter reads `polling.votehub.com/polls`, which pages as `{ items, total }` (default 50,
  at most 500): it asks for 500 at a time and follows `offset` until it has `total`; a short read
  is "source unavailable", never a partial list.
- Licence assumed unchanged (CC BY 4.0, last read 2026-11-04); Sean to confirm on
  votehub.com/polls/api in a browser.

### E-50 Build version in the footer

- The footer shows the release version and short commit ("v2026.12.3 · a1b2c3d"), the commit
  linked to GitHub, the deploy context when it isn't production, and a "Source on GitHub" link.
- Worked out once at build time (`scripts/build-info.ts` via `next.config.ts`); no git at
  runtime. `/version.json` serves the same values.
- Version: the release tag on the commit; an untagged production build gets the number
  `release.yml` is assigning (D-36); other builds show the nearest release plus commits since;
  without tags, the `package.json` version. Commit: Netlify `COMMIT_REF`, else `git rev-parse`.

### E-51 robots.txt and sitemap

- `/robots.txt` allows all crawlers and names `https://electa.seanfinch.com/sitemap.xml`.
- `/sitemap.xml` lists every public page from the same lists the pages' `generateStaticParams`
  read: hubs, election years, maps, states, voting guides, presidential years and states,
  statewide 2026 races, seat histories, shifts, poll races and past polls.
- No redirects, stand-in ids or machine endpoints; a source that is down drops its pages.
- Every listed URL answers 200 on a local production build.

### E-52 Canonical URLs and share images

- `metadataBase` is the production host, so every page's canonical and og:image are absolute.
- Every page with its own URL sets `alternates.canonical` to the path the sitemap lists;
  redirects (/map, /president, /shifts) set none.
- `/` has a site share card; `/races/<id>` has one naming the race from its id alone, so the
  card states no fact and needs no source fetch.

### E-35 2027 and 2028 elections

- `/elections` and `/elections/<year>` (2026, 2027, 2028): every contest on the ballot, grouped
  by office, with its dates and the source each date and seat list comes from (checked date as
  the "as of"). 2026 links to its live pages.
- 2027: Kentucky, Louisiana and Mississippi governors (official state calendars); Minnesota's
  Senate special as "expected" (news report) until the state publishes it.
- 2028: president; the 34 class III Senate seats plus Tennessee's special (expected); the 11
  governors elected in 2024; all 435 House seats by the 2020 apportionment.
- No candidates are listed: "No candidates yet" until an official list exists (E-38).
- Seat lists are tested against the history files (class III = 2022's regular Senate races,
  governors = 2024's), and the apportionment against 435 seats and 538 electors.

### E-36 2028 electoral-college map

- `/elections/2028/electoral-college`: every state's electoral votes (2020 apportionment, National Archives),
  270 to win, Maine and Nebraska's district electors shown separately, on a neutral fill (no
  projection or past-result colouring by default). Text table alternative.

### E-37 Primary calendar

- The 2028 presidential primary and caucus calendar per party as each party and state sets it,
  and the 2027–28 state primary dates, each linked to its official source with a checked date.
  Dates not yet set say so; nothing is filled in from expectations.
- Shipped: `/elections/<year>/primaries` with the DNC's six early contests and dates, the RNC's
  Iowa-first decision (no dates published), New Hampshire's law beside its DNC slot, and the 2027
  state primaries. Still to do: 2028 state primary dates as each election office publishes them.

### E-39 Full results history (Sean, 2026-12-18)

- Every previous US election for president, Senate, House and governor, back as far as a source
  with a compatible licence goes, by state and by county or district where available; extends
  E-15 (Senate from 1976, House and governor from 2006) and E-22 (president).
- Sources to research (terms first, D-29 style): MEDSL president, House and county files (CC0;
  the House file needs a guestbook form); Clerk of the House "Statistics of the Presidential and
  Congressional Election" (public domain, 1920 on); FEC "Federal Elections" (public domain, 1982
  on); ICPSR 0001 historical returns 1824–1968 (check redistribution terms); state canvass
  reports for governors; Wikipedia only as a credited CC BY-SA fallback.
- House 1976–2004 shipped (D-44, D-45): MEDSL's House file (v12, CC0) via TidyTuesday's pinned
  copy, so every House seat's history now runs 1976–2024 and `/shifts/house` from 1978. Louisiana
  members elected in the open primary show "won in the primary" with no count.
- Governors 1976–2005 shipped (D-46): Ciftci's Elections Archive (CC BY 4.0), read from its
  API; 381 races, 130 of them Wikipedia-read and credited as such. Gaps: AZ 1990,
  KY 1991 and 1995, PA 1978, CA 2002 (permission pending), Louisiana runoffs.
- Still to do: governors before 2006 (no clean licensed source found; DATA-SOURCES lists what
  was checked), House specials before 2006, Louisiana Senate placeholders (shown as unopposed),
  county results (E-21).

### E-44 Past polls (Sean, 2026-12-18)

- For each past election with data: the polls published before Election Day, credited per
  pollster with dates, sample and population, set beside the result (poll error shown only with
  a published method, D-20).
- Sources to research: the FiveThirtyEight polls archive on GitHub (check licence and coverage
  after its 2025 shutdown), VoteHub's history (CC BY 4.0, how far back), Wikipedia poll tables
  (CC BY-SA), Roper Center (subscription; likely blocked). Polls agent's area (E-24): coordinate.
- First slice shipped (D-41 to D-43): `/polls/past`, `/polls/past/<cycle>` and
  `/polls/past/<cycle>/<race>` for 2,167 general-election races, 1998–2022, from 538's raw polls
  file (CC BY 4.0): every poll question with its median field day, Electa's average as of the
  last poll, 538's result shares, and a link to the race's result page (E-15, E-22).
- Still to do: 2024 polls (VoteHub history, if its terms and API allow); full fieldwork dates and
  populations (538's archived per-cycle poll files, if licensed); primaries and the generic
  ballot. Done with E-39: each seat-history card and presidential page links to its past polls.

### E-30 CivicDuty link

- CivicDuty (https://civicduty.app) covers Georgia legislation, local government and officials'
  votes, so `/vote/ga` lists it under "Related tools", apart from the official links and
  labelled as an independent site, not an official election source (D-37).
- The footer carries one plain "Related" link to it with the same label. No endorsement wording.

### E-45 Prediction markets: terms

- Kalshi, Polymarket and PredictIt each have a `docs/DATA-SOURCES.md` row: endpoints, auth, rate
  limit, terms quoted with the date read, attribution, and a verdict.
- A market is integrated only where its terms allow public display (D-34). Markets left out get
  an ATTENTION item with the route to permission.
- The election-night rule is recorded (D-35).

### E-46 Polymarket adapter

- `src/lib/sources/polymarket/`: zod schemas for Gamma `/events` (including the JSON-string
  fields) and mapping to source-agnostic `Market` domain types (`src/lib/markets/`).
- A reviewed mapping table (event id and slug → Electa contest key) for 2027 governors and 2028
  president, nominees and chamber control. Nothing is matched by name; unmapped events are
  never shown. Tests check every mapped id against recorded fixtures.
- Placeholder and closed outcomes are dropped; prices are read as Polymarket reports them.

### E-47 /markets hub

- The Gamma fetch through `fetchSource`, with a cache of minutes written next to it.
- A "Prediction markets" page, labelled "markets, not polls", with a short neutral explanation:
  prices reflect traders' bets, not surveys of voters, and are not forecasts by Electa.
- Per contest, each market side by side, never averaged or ranked against each other: each
  outcome's price as reported, the source's update time and Electa's fetch time, volume, a link
  to the market and a credit. Outcome order and any cut-off are stated on the page.
- Party colours from tokens with text labels; "source unavailable" per market; on `/sources`.

### E-48 Market price history

- A small price-over-time chart per market from the source's history endpoint (Polymarket:
  `data-api.polymarket.com/v2/prices-history`), with a text alternative, dates and source.

### E-49 Markets on race pages and election night

- Waits for 2027/2028 race pages (none exist yet; E-35 adds year hubs only). Then each race page
  shows its contest's market section with the same `MarketCard` as `/markets`.
- D-35 on race pages too (`/markets` applies it since E-47 via `marketsHidden`), and never on
  `/live`.

### E-55 Unique nav landmark names on phones

- At 390px the masthead nav and the bottom bar were both named "Primary", so axe
  `landmark-unique` failed. The bottom bar is now "Sections"; the masthead keeps "Primary".
- axe (wcag2a/aa, best-practice) shows no `landmark-unique` on `/`, a race page and a state page
  at 390px.
