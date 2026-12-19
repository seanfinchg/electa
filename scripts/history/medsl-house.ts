// MIT Election Data and Science Lab's House file (1976–2022): one row per candidate per party
// line, votes only. Like its Senate file it has no winner column, so the winner is the candidate
// with the most votes in the deciding round, with the cases below handled so nothing is guessed:
//
// - A runoff (`runoff` TRUE) replaces the first round it decided (Louisiana 2002, Texas 1996).
// - Texas's November 1996 elections in its 13 court-redrawn districts are coded as special
//   primaries (`stage` PRI, `special` TRUE): an all-candidate vote in place of that year's
//   general. They are stored as the regular 1996 election; a runoff replaces them where held.
// - In Louisiana from 1978 (its open primary system) and in those Texas rounds, a majority was
//   needed to win outright, so a round where nobody passed 50% and no runoff is in the file gets
//   no winner. Before 1978 Louisiana's general was won on a plurality.
// - A race MEDSL marks with its "1 vote of 1" placeholder has no count. Elsewhere that is an
//   unopposed candidate; in Louisiana from 1978 it is a member elected outright in the open
//   primary, which the file doesn't carry.
import { z } from "zod";

import type { PastElection } from "../../src/lib/history/schema.ts";
import {
  combineLines,
  isCandidateName,
  listCandidates,
  titleCase,
  type CandidateLine,
  type Party,
  type SeatElection,
} from "./common.ts";
import type { Row } from "./delimited.ts";
import { parseRows } from "./medsl.ts";

const flag = z.string().transform((value) => value.trim().toUpperCase() === "TRUE");
const count = z.string().transform((value, context) => {
  const parsed = Number(value);
  if (value.trim() === "" || !Number.isFinite(parsed)) {
    context.addIssue({ code: "custom", message: `not a number: "${value}"` });
    return z.NEVER;
  }
  return Math.round(parsed);
});

const HouseRowSchema = z.object({
  year: count,
  state_po: z.string().regex(/^[A-Z]{2}$/),
  district: z.string().regex(/^\d+$/),
  stage: z.string(),
  runoff: flag,
  special: flag,
  candidate: z.string(),
  party: z.string(),
  mode: z.string(),
  candidatevotes: count,
  totalvotes: count,
});

type HouseRow = z.infer<typeof HouseRowSchema>;

// The file spells parties as the House Clerk's reports do. Only these labels are the two major
// parties: Minnesota's Democrats are the Democratic-Farmer-Labor party, and its Republicans ran as
// Independent-Republicans from 1975 to 1995. Labels that merely contain a party's name
// ("National Democrat", "Pro-Democracy Reform") are other parties, and so are parties whose name
// contains "Independent" ("American Independent", "Independent American"): only a candidate
// running without a party counts as independent.
const PARTY: Readonly<Record<string, Party>> = {
  DEMOCRAT: "democratic",
  "DEMOCRATIC-FARMER-LABOR": "democratic",
  "DEMOCRATIC-FARM-LABOR": "democratic",
  REPUBLICAN: "republican",
  "INDEPENDENT-REPUBLICAN": "republican",
  INDEPENDENT: "independent",
  INDEPENDENTS: "independent",
  "NO PARTY": "independent",
  "NO PARTY AFFILIATION": "independent",
};

export const housePartyOf = (label: string): Party => PARTY[label.trim().toUpperCase()] ?? "other";

const toLine = (row: HouseRow, placeholder: boolean): CandidateLine => ({
  name: row.candidate,
  party: housePartyOf(row.party),
  label: titleCase(row.party.trim() || "None given"),
  votes: placeholder ? undefined : row.candidatevotes,
  won: false,
});

// Louisiana's open primary, first held for Congress in 1978: from then on a November round
// needed a majority, and a member who won a majority in the primary had no November vote.
const LOUISIANA_OPEN_PRIMARY_FROM = 1978;
const louisianaOpenPrimary = (row: HouseRow) =>
  row.state_po === "LA" && row.year >= LOUISIANA_OPEN_PRIMARY_FROM;

type Round = "general" | "runoff" | "all-candidate";

const roundOf = (row: HouseRow): Round | undefined => {
  const stage = row.stage.trim().toUpperCase();
  if (stage === "GEN") return row.runoff ? "runoff" : "general";
  // Texas 1996 (see the top of this file). Other primaries aren't elections to the seat.
  if (stage === "PRI" && row.special && row.state_po === "TX" && row.year === 1996)
    return "all-candidate";
  return undefined;
};

const outcomeOf = (
  rows: readonly HouseRow[],
  round: Round,
  lines: readonly CandidateLine[],
  placeholder: boolean,
): PastElection["outcome"] => {
  const first = rows[0];
  if (first === undefined || lines.length === 0) return "no-winner";
  if (placeholder) return louisianaOpenPrimary(first) ? "primary-not-included" : "unopposed";
  if (lines.length === 1) return "unopposed";
  const needsMajority =
    round === "all-candidate" || (round === "general" && louisianaOpenPrimary(first));
  const top = lines[0]?.votes ?? 0;
  if (needsMajority && top * 2 <= first.totalvotes) return "runoff-not-included";
  return "won";
};

const toElection = (rows: readonly HouseRow[], round: Round, special: boolean): PastElection => {
  const first = rows[0];
  const reported = first?.totalvotes ?? 0;
  const placeholder = reported <= 1;
  const totalVotes = placeholder ? undefined : reported;
  const uncounted = rows
    .filter((row) => !isCandidateName(row.candidate))
    .reduce((sum, row) => sum + row.candidatevotes, 0);
  const lines = combineLines(
    rows.filter((row) => isCandidateName(row.candidate)).map((row) => toLine(row, placeholder)),
  );
  const outcome = outcomeOf(rows, round, lines, placeholder);
  const decided = outcome !== "runoff-not-included" && outcome !== "no-winner";
  const marked = lines.map((line, index) => ({ ...line, won: decided && index === 0 }));
  return {
    year: first?.year ?? 0,
    ...(special ? { special: true as const } : {}),
    ...(round === "runoff" ? { runoff: true as const } : {}),
    ...(totalVotes === undefined ? {} : { totalVotes }),
    ...listCandidates(marked, placeholder ? 0 : uncounted, totalVotes),
    outcome,
    source: "medsl-house",
  };
};

// A special election to fill a vacancy (none before 2006 in this file, but kept apart if any
// appear). Texas 1996's all-candidate rounds are the regular election, not a vacancy.
const isVacancySpecial = (row: HouseRow, round: Round) => row.special && round !== "all-candidate";

// House generals before `beforeYear` (later years come from the Cha–Kuriwaki–Snyder file).
// Seat ids match that file's: "PA-07", and "WY-AL" for a state's only seat.
export const medslHouse = (rows: readonly Row[], beforeYear: number): SeatElection[] => {
  const parsed = parseRows(rows, HouseRowSchema).filter((row) => row.year < beforeYear);
  for (const row of parsed)
    if (row.mode.trim().toUpperCase() !== "TOTAL")
      throw new Error(`MEDSL House ${row.year} ${row.state_po}: votes split by mode "${row.mode}"`);

  type Contest = { rows: HouseRow[]; round: Round; special: boolean };
  const contests = new Map<string, Map<Round, Contest>>();
  for (const row of parsed) {
    const round = roundOf(row);
    if (round === undefined) continue;
    const special = isVacancySpecial(row, round);
    const key = `${row.year}|${row.state_po}|${Number(row.district)}|${special}`;
    const rounds = contests.get(key) ?? new Map<Round, Contest>();
    const contest = rounds.get(round) ?? { rows: [], round, special };
    contest.rows.push(row);
    rounds.set(round, contest);
    contests.set(key, rounds);
  }

  // Seats per state and year, from that year's regular elections, to spot at-large seats.
  const seats = new Map<string, Set<number>>();
  for (const [key, rounds] of contests) {
    const [year, state, district, special] = key.split("|");
    if (special === "true" || rounds.size === 0) continue;
    const stateYear = `${year}|${state}`;
    seats.set(stateYear, (seats.get(stateYear) ?? new Set()).add(Number(district)));
  }

  return [...contests.entries()].flatMap(([key, rounds]) => {
    // The runoff decided the seat when there was one.
    const contest = rounds.get("runoff") ?? rounds.get("general") ?? rounds.get("all-candidate");
    if (contest === undefined) return [];
    const [year = "", state = "", district = ""] = key.split("|");
    const inState = seats.get(`${year}|${state}`)?.size ?? 1;
    const seat =
      inState <= 1 || district === "0" ? `${state}-AL` : `${state}-${district.padStart(2, "0")}`;
    return [{ seat, election: toElection(contest.rows, contest.round, contest.special) }];
  });
};
