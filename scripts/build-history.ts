// Builds the race-history dataset, public/history/<office>.json, from published CC0 datasets on
// Harvard Dataverse. Run it again when a source publishes a new version (update the version and
// file id in src/lib/sources/<source>/source.ts first).
//
//   pnpm history:build        (node scripts/build-history.ts)
//
// Sources (docs/DATA-SOURCES.md):
//   - MIT Election Data and Science Lab: Senate 1976–2004, and House 1976–2004 (its House file is
//     read from TidyTuesday's pinned CC0 copy, since Dataverse gates it behind a guestbook form).
//   - Cha, Kuriwaki and Snyder: Senate, House and governor 2006–2024 (records winners and runoffs).
//   - Firat Ciftci's Elections Archive: governor 1976–2005, read from the snapshot that
//     scripts/fetch-ciftci-governors.ts records in .local/history (run it first; the build itself
//     never calls the archive's API).
//   - MIT Election Data and Science Lab: president by state 1976–2024 (public/history/president.json).
// Downloads are cached in .local/history. The output keeps the leading candidates of each race
// and sums the rest (scripts/history/common.ts), so the files stay small enough to commit.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import {
  HistoryFileSchema,
  type DatasetSource,
  type HistoryOffice,
  type PastElection,
} from "../src/lib/history/schema.ts";
import { CKS_CANDIDATES } from "../src/lib/sources/cks/source.ts";
import { PresidentFileSchema } from "../src/lib/history/president-schema.ts";
import { MEDSL_HOUSE, MEDSL_PRESIDENT, MEDSL_SENATE } from "../src/lib/sources/medsl/source.ts";
import { ciftciGovernors } from "./history/ciftci-governor.ts";
import { cksElections } from "./history/cks.ts";
import { byNewest, withSenateClasses, type SeatElection } from "./history/common.ts";
import { parseDelimited } from "./history/delimited.ts";
import { medslSenate } from "./history/medsl.ts";
import { medslHouse } from "./history/medsl-house.ts";
import { medslPresident } from "./history/medsl-president.ts";

const CACHE = ".local/history";
const CIFTCI_SNAPSHOT = `${CACHE}/ciftci-governors-1976-2005.json`;
const OUT = "public/history";
// The first year taken from the Cha–Kuriwaki–Snyder file for the Senate and the House: from then
// on it is the only source used, so the two datasets never overlap (DECISIONS D-44).
const CKS_FROM = 2006;

const download = async (source: DatasetSource): Promise<string> => {
  const file = `${CACHE}/${source.id}-${source.version}.txt`;
  if (!existsSync(file)) {
    if (source.fileId === undefined && source.mirror === undefined)
      throw new Error(`${source.id}: no file to download`);
    mkdirSync(CACHE, { recursive: true });
    const query = source.format === "csv" ? "?format=original" : "";
    const url =
      source.mirror?.url ??
      `https://dataverse.harvard.edu/api/access/datafile/${source.fileId}${query}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "Electa history build (+https://electa.seanfinch.com)" },
    });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    const body = Buffer.from(await response.arrayBuffer());
    const sha256 = createHash("sha256").update(body).digest("hex");
    if (source.mirror !== undefined && sha256 !== source.mirror.sha256)
      throw new Error(`${url}: SHA-256 ${sha256}, expected ${source.mirror.sha256}`);
    writeFileSync(file, body);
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
  write("house", [
    ...medslHouse(parseDelimited(await download(MEDSL_HOUSE), ","), CKS_FROM),
    ...cksElections(cksRows, "H"),
  ]);
  if (!existsSync(CIFTCI_SNAPSHOT))
    throw new Error(`${CIFTCI_SNAPSHOT} missing: run node scripts/fetch-ciftci-governors.ts first`);
  const ciftci = ciftciGovernors(JSON.parse(readFileSync(CIFTCI_SNAPSHOT, "utf8")), CKS_FROM);
  for (const { path, reason } of ciftci.skipped)
    process.stdout.write(`governor: left out ${path}: ${reason}\n`);
  write("governor", [...ciftci.elections, ...cksElections(cksRows, "G")]);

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
