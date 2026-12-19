// Builds the race-history dataset, public/history/<office>.json, from published CC0 datasets on
// Harvard Dataverse. Run it again when a source publishes a new version (update the version and
// file id in src/lib/sources/<source>/source.ts first).
//
//   pnpm history:build        (node scripts/build-history.ts)
//
// Sources (docs/DATA-SOURCES.md):
//   - MIT Election Data and Science Lab: Senate 1976–2004.
//   - Cha, Kuriwaki and Snyder: Senate, House and governor 2006–2024 (records winners and runoffs).
//   - MIT Election Data and Science Lab: president by state 1976–2024 (public/history/president.json).
// Downloads are cached in .local/history. The output keeps the leading candidates of each race
// and sums the rest (scripts/history/common.ts), so the files stay small enough to commit.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import {
  HistoryFileSchema,
  type DatasetSource,
  type HistoryOffice,
  type PastElection,
} from "../src/lib/history/schema.ts";
import { CKS_CANDIDATES } from "../src/lib/sources/cks/source.ts";
import { PresidentFileSchema } from "../src/lib/history/president-schema.ts";
import { MEDSL_PRESIDENT, MEDSL_SENATE } from "../src/lib/sources/medsl/source.ts";
import { cksElections } from "./history/cks.ts";
import { byNewest, withSenateClasses, type SeatElection } from "./history/common.ts";
import { parseDelimited } from "./history/delimited.ts";
import { medslSenate } from "./history/medsl.ts";
import { medslPresident } from "./history/medsl-president.ts";

const CACHE = ".local/history";
const OUT = "public/history";
// The first year taken from the Cha–Kuriwaki–Snyder file for the Senate.
const CKS_FROM = 2006;

const download = async (source: DatasetSource): Promise<string> => {
  const file = `${CACHE}/${source.id}-${source.version}.txt`;
  if (!existsSync(file)) {
    mkdirSync(CACHE, { recursive: true });
    const query = source.format === "csv" ? "?format=original" : "";
    const url = `https://dataverse.harvard.edu/api/access/datafile/${source.fileId}${query}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "Electa history build (+https://electa.seanfinch.com)" },
    });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  }
  return readFileSync(file, "utf8");
};

const write = (office: HistoryOffice, entries: readonly SeatElection[]) => {
  const seats: Record<string, PastElection[]> = {};
  for (const { seat, election } of entries) (seats[seat] ??= []).push(election);
  const sorted = Object.fromEntries(
    Object.keys(seats)
      .toSorted()
      .map((seat) => [seat, (seats[seat] ?? []).toSorted(byNewest)]),
  );
  // Parse what we're about to write, so the app can never receive a file its schema rejects.
  const file = HistoryFileSchema.parse({ office, seats: sorted });
  mkdirSync(OUT, { recursive: true });
  const json = JSON.stringify(file);
  writeFileSync(`${OUT}/${office}.json`, `${json}\n`);
  const years = entries.map((entry) => entry.election.year);
  process.stdout.write(
    `${office}: ${Object.keys(sorted).length} seats, ${entries.length} elections, ` +
      `${Math.min(...years)}–${Math.max(...years)}, ${Math.round(json.length / 1024)} KB\n`,
  );
};

const main = async () => {
  const senateText = await download(MEDSL_SENATE);
  const cksRows = parseDelimited(await download(CKS_CANDIDATES), "\t");

  write(
    "senate",
    withSenateClasses([
      ...medslSenate(parseDelimited(senateText, ","), CKS_FROM),
      ...cksElections(cksRows, "S"),
    ]),
  );
  write("house", cksElections(cksRows, "H"));
  write("governor", cksElections(cksRows, "G"));

  const president = PresidentFileSchema.parse(
    medslPresident(parseDelimited(await download(MEDSL_PRESIDENT), ",")),
  );
  const json = JSON.stringify(president);
  writeFileSync(`${OUT}/president.json`, `${json}\n`);
  const years = Object.keys(president.years);
  process.stdout.write(
    `president: ${years.length} elections, ${years[0]}–${years.at(-1)}, ${Math.round(json.length / 1024)} KB\n`,
  );
};

await main();
