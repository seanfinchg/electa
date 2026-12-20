// Records the governor results 1976–2005 that the history build reads for the years before the
// Cha–Kuriwaki–Snyder file starts (2006), from Firat Ciftci's Elections Archive
// (electionsarchive.com, data CC BY 4.0), into .local/history/ciftci-governors-1976-2005.json.
// Run it before `pnpm history:build`, which reads that file and never calls the archive. The
// snapshot isn't committed (the data gate keeps real records over 100 KB out of data folders);
// the built public/history/governor.json is the pinned copy, and the archive's site is live, so
// a later run can differ: review the diff.
//
//   node scripts/fetch-ciftci-governors.ts
//
// The archive's API is free and keyless; its terms ask for a reasonable rate, so requests are
// spaced and cached in .local/history/ciftci-api. One seed contest per state gives the state's
// governor series; each 1976–2005 contest in it is then read for its statewide rows and source.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { z } from "zod";

import { STATE_NAMES } from "./history/ciftci-governor.ts";

const API = "https://electionsarchive.com/api/v1";
const CACHE = ".local/history/ciftci-api";
const OUT = ".local/history/ciftci-governors-1976-2005.json";
const FIRST_YEAR = 1976;
const LAST_YEAR = 2005;
const PAUSE_MS = 600;

// Only the fields read below; the archive's responses carry many more.
const SourceSchema = z
  .object({
    publisher: z.string().nullish(),
    title: z.string().nullish(),
    url: z.string().nullish(),
    license: z.string().nullish(),
  })
  .nullable();
const ContestSchema = z.object({
  path: z.string(),
  election: z.object({ year: z.number(), date: z.string() }),
  series: z.array(
    z.object({
      year: z.number(),
      path: z.string(),
      gap: z.boolean().nullish(),
      notional: z.boolean().nullish(),
      annulled: z.boolean().nullish(),
    }),
  ),
  current: z
    .object({
      valid: z.number().nullish(),
      sets: z.array(z.object({ isDefault: z.boolean().nullish(), source: SourceSchema })).nullish(),
    })
    .nullable(),
  rows: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      short: z.string().nullish(),
      current: z
        .object({
          votes: z.number().nullish(),
          outcome: z.string().nullish(),
          isIndependent: z.boolean().nullish(),
          isWriteIn: z.boolean().nullish(),
        })
        .nullish(),
    }),
  ),
});
type Contest = z.infer<typeof ContestSchema>;
const LocateSchema = z.object({ id: z.string() });
const SearchSchema = z.array(z.object({ path: z.string() }));

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The cache key matches the one-off recorder this snapshot was first made with, so a re-run
// reuses its responses.
const get = async <T>(path: string, schema: z.ZodType<T>): Promise<T> => {
  const file = `${CACHE}/${encodeURIComponent(path).slice(0, 200)}.json`;
  if (existsSync(file)) return schema.parse(JSON.parse(readFileSync(file, "utf8")));
  const response = await fetch(`${API}${path}`, {
    headers: { "User-Agent": "Electa history build (+https://electa.seanfinch.com)" },
  });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  const body = await response.text();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, body);
  await sleep(PAUSE_MS);
  return schema.parse(JSON.parse(body));
};

const contestAt = async (path: string): Promise<Contest> => {
  const { id } = await get(
    `/contests/locate?${new URLSearchParams({ path }).toString()}`,
    LocateSchema,
  );
  return get(`/contests/${id}`, ContestSchema);
};

const seedFor = async (state: string, name: string): Promise<string | undefined> => {
  for (const year of [2002, 2003, 1990]) {
    const query = new URLSearchParams({
      q: `${year} ${name} gubernatorial election`,
      types: "contest",
      limit: "8",
    });
    const found = await get(`/search?${query.toString()}`, SearchSchema);
    const hit = found.find(
      (entry) =>
        entry.path.startsWith(`us/${state.toLowerCase()}/`) &&
        entry.path.endsWith("-general/governor"),
    );
    if (hit !== undefined) return hit.path;
  }
  return undefined;
};

const main = async () => {
  const contests = [];
  for (const [state, name] of Object.entries(STATE_NAMES)) {
    const seed = await seedFor(state, name);
    if (seed === undefined) throw new Error(`${state}: no governor contest found`);
    const { series } = await contestAt(seed);
    const paths = series
      .filter((entry) => entry.year >= FIRST_YEAR && entry.year <= LAST_YEAR)
      .filter((entry) => entry.gap !== true && entry.notional !== true && entry.annulled !== true)
      .map((entry) => entry.path);
    for (const path of paths) {
      const contest = await contestAt(path);
      const sets = contest.current?.sets ?? [];
      const source = (sets.find((set) => set.isDefault === true) ?? sets[0])?.source ?? null;
      contests.push({
        state,
        path: contest.path,
        date: contest.election.date,
        totalVotes: contest.current?.valid ?? null,
        source: {
          publisher: source?.publisher ?? null,
          title: source?.title ?? null,
          url: source?.url ?? null,
          licence: source?.license ?? null,
        },
        rows: contest.rows.map((row) => ({
          name: row.label,
          // Rows keyed "kind:…" are pooled tallies (write-ins, scattering, "other votes"); the
          // adapter counts them as other votes.
          candidate: !row.key.startsWith("kind:"),
          party: row.short ?? null,
          independent: row.current?.isIndependent === true,
          writeIn: row.current?.isWriteIn === true,
          votes: row.current?.votes ?? null,
          elected: row.current?.outcome === "elected",
          advanced: row.current?.outcome === "advanced",
        })),
      });
    }
    process.stdout.write(`${state}: ${paths.length}\n`);
  }
  mkdirSync(".local/history", { recursive: true });
  const snapshot = {
    archive: "Elections Archive (electionsarchive.com), API v1",
    recorded: new Date().toISOString().slice(0, 10),
    contests,
  };
  writeFileSync(OUT, `${JSON.stringify(snapshot, null, 1)}\n`);
  process.stdout.write(`${contests.length} contests written to ${OUT}\n`);
};

await main();
