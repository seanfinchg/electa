// Governor results 1976–2005 from the snapshot of Firat Ciftci's Elections Archive
// (.local/history/ciftci-governors-1976-2005.json, recorded by scripts/fetch-ciftci-governors.ts). The
// archive is CC BY 4.0, but it passes on each contest's own source, and those differ:
//
// - State canvasses and other public records, and CC BY sources, are stored as "ciftci".
// - Totals the archive read from Wikipedia (CC BY-SA 4.0) are stored as "ciftci-wikipedia", so
//   each page credits Wikipedia and its licence beside the archive.
// - Sources the archive holds without the publisher's permission yet ("Pending: …") are left out,
//   and so is any source that forbids redistribution.
//
// Winners are the archive's recorded winners ("elected"), never worked out from the count here.
import { z } from "zod";

import type { DatasetId, PastElection } from "../../src/lib/history/schema.ts";
import {
  combineLines,
  isCandidateName,
  listCandidates,
  type CandidateLine,
  type Party,
  type SeatElection,
} from "./common.ts";

export const STATE_NAMES: Readonly<Record<string, string>> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

const RowSchema = z.object({
  name: z.string(),
  candidate: z.boolean(),
  party: z.string().nullable(),
  independent: z.boolean(),
  writeIn: z.boolean(),
  votes: z.number().int().nonnegative().nullable(),
  elected: z.boolean(),
  // Went on to a runoff the snapshot doesn't hold (Louisiana's October open primary).
  advanced: z.boolean(),
});

const ContestSchema = z.object({
  state: z.string().regex(/^[A-Z]{2}$/),
  path: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  totalVotes: z.number().int().nonnegative().nullable(),
  source: z.object({
    publisher: z.string().nullable(),
    title: z.string().nullable(),
    url: z.string().nullable(),
    licence: z.string().nullable(),
  }),
  rows: z.array(RowSchema),
});
export type CiftciContest = z.infer<typeof ContestSchema>;

const CiftciSnapshotSchema = z.object({
  archive: z.string(),
  recorded: z.string(),
  contests: z.array(ContestSchema),
});

// The archive's party names, as it shortens them. Only these are the two major parties
// (Minnesota's Democrats run as the Democratic-Farmer-Labor party, its Republicans ran as
// Independent-Republicans from 1975 to 1995); "Independent Democrat", "Aloha Democratic" and
// "Republican Moderate" are other parties.
const PARTY: Readonly<Record<string, Party>> = {
  DEMOCRATIC: "democratic",
  "DEMOCRATIC-FARMER-LABOR": "democratic",
  "CALIFORNIA DEMOCRATIC PARTY": "democratic",
  REPUBLICAN: "republican",
  "INDEPENDENT-REPUBLICAN": "republican",
  "INDEPENDENT-REPUBLICANS": "republican",
  "INDEPENDENT-REPUBLICANS OF MINNESOTA": "republican",
  INDEPENDENT: "independent",
};

const partyOf = (row: z.infer<typeof RowSchema>): Party => {
  if (row.party === null) return row.independent ? "independent" : "other";
  return PARTY[row.party.trim().toUpperCase()] ?? "other";
};

const labelOf = (row: z.infer<typeof RowSchema>): string => {
  const party = row.party?.trim() ?? "";
  if (party !== "") return party;
  return row.independent ? "Independent" : "None given";
};

type Use = { use: true; source: DatasetId } | { use: false; reason: string };

// Which dataset id a contest is stored under, or why it is left out (DATA-SOURCES).
export const sourceUse = (licence: string | null): Use => {
  const text = (licence ?? "").trim();
  if (/^CC BY-SA/i.test(text)) return { use: true, source: "ciftci-wikipedia" };
  if (/^pending/i.test(text)) return { use: false, reason: `permission pending (${text})` };
  if (
    /\b(NC|ND)\b|non-?commercial|no derivatives|not (be )?redistribut/i.test(text) &&
    !/^no license stated/i.test(text)
  )
    return { use: false, reason: `terms restrict reuse (${text})` };
  return { use: true, source: "ciftci" };
};

// A recall's replacement vote (California 2003) and a special election fill a vacancy; the path
// names the election ("…/2003-10-07-recall/governor").
const isSpecial = (path: string): boolean => /\/\d{4}-\d{2}-\d{2}-(special|recall)\//.test(path);

// Louisiana's governor is chosen in an open primary in October or November; when nobody wins a
// majority the top two meet in a runoff, which the archive files apart and the snapshot doesn't
// hold. Such a round is marked as a first round, never given a winner from its count.
const LOUISIANA_OPEN_PRIMARY_FROM = 1975;
const wentToRunoff = (contest: CiftciContest, lines: readonly CandidateLine[]): boolean => {
  if (contest.rows.some((row) => row.advanced)) return true;
  const year = Number(contest.date.slice(0, 4));
  if (contest.state !== "LA" || year < LOUISIANA_OPEN_PRIMARY_FROM) return false;
  const total = contest.totalVotes ?? 0;
  return total > 0 && (lines[0]?.votes ?? 0) * 2 <= total;
};

// States where a governor needed a majority of the vote in 1976–2005, the rest going to a runoff
// (Georgia, Louisiana) or to the legislature (Mississippi, Vermont). Everywhere else a plurality
// won, so when a source the archive read records only votes (New Hampshire 2000 and 2002), the
// candidate with the most votes is the winner, as for the Senate and House before 2006. A tie
// gets no winner.
const MAJORITY_STATES = new Set(["GA", "LA", "MS", "VT"]);
const withPluralityWinner = (state: string, lines: CandidateLine[]): CandidateLine[] => {
  const [first, second] = lines;
  if (lines.some((line) => line.won) || MAJORITY_STATES.has(state)) return lines;
  if (first?.votes === undefined || (second !== undefined && (second.votes ?? 0) >= first.votes))
    return lines;
  return lines.map((line, index) => ({ ...line, won: index === 0 }));
};

const outcomeOf = (lines: readonly CandidateLine[], runoff: boolean): PastElection["outcome"] => {
  if (lines.some((line) => line.won)) return lines.length === 1 ? "unopposed" : "won";
  return runoff ? "runoff-not-included" : "no-winner";
};

const toElection = (contest: CiftciContest, source: DatasetId): PastElection => {
  const year = Number(contest.date.slice(0, 4));
  const counted = contest.rows.filter((row) => row.candidate && isCandidateName(row.name));
  const uncounted = contest.rows
    .filter((row) => !counted.includes(row))
    .reduce((sum, row) => sum + (row.votes ?? 0), 0);
  const noCount = counted.every((row) => row.votes === null);
  const lines: CandidateLine[] = combineLines(
    counted.map((row) => ({
      name: row.name,
      party: partyOf(row),
      label: labelOf(row),
      votes: row.votes ?? undefined,
      won: row.elected,
    })),
  );
  const totalVotes = noCount ? undefined : (contest.totalVotes ?? undefined);
  const runoff = !lines.some((line) => line.won) && wentToRunoff(contest, lines);
  const marked = runoff ? lines : withPluralityWinner(contest.state, lines);
  const outcome = outcomeOf(marked, runoff);
  return {
    year,
    ...(isSpecial(contest.path) ? { special: true as const } : {}),
    ...(totalVotes === undefined ? {} : { totalVotes }),
    ...listCandidates(marked, noCount ? 0 : uncounted, totalVotes),
    outcome,
    source,
    sourceName: contest.source.publisher ?? "Elections Archive",
    sourceUrl: contest.source.url ?? `https://electionsarchive.com/${contest.path}`,
  };
};

export type Skipped = { path: string; reason: string };

// Governor elections from `fromYear` up to (not including) `beforeYear`. Seat ids are the state
// ("GA"), as in the Cha–Kuriwaki–Snyder file.
export const ciftciGovernors = (
  snapshot: unknown,
  beforeYear: number,
): { elections: SeatElection[]; skipped: Skipped[] } => {
  const { contests } = CiftciSnapshotSchema.parse(snapshot);
  const elections: SeatElection[] = [];
  const skipped: Skipped[] = [];
  for (const contest of contests) {
    if (Number(contest.date.slice(0, 4)) >= beforeYear) continue;
    const use = sourceUse(contest.source.licence);
    if (!use.use) {
      skipped.push({ path: contest.path, reason: use.reason });
      continue;
    }
    elections.push({ seat: contest.state, election: toElection(contest, use.source) });
  }
  return { elections, skipped };
};
