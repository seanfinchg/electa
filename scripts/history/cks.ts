// Cha, Kuriwaki and Snyder, "Candidates in American General Elections" (2006–2024): one row per
// candidate with the race's recorded winner (`won`) and a runoff flag (when set, the votes are the
// runoff's). Senate rows carry the seat's class in `dist`; House rows the district number.
import { z } from "zod";

import type { PastElection } from "../../src/lib/history/schema.ts";
import {
  combineLines,
  isCandidateName,
  listCandidates,
  type CandidateLine,
  type Party,
} from "./common.ts";
import type { Row } from "./delimited.ts";
import type { SeatElection } from "./common.ts";

const decimal = z.string().transform((value, context) => {
  if (value.trim() === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    context.addIssue({ code: "custom", message: `not a number: "${value}"` });
    return z.NEVER;
  }
  return Math.round(parsed);
});

const RowSchema = z.object({
  year: decimal.pipe(z.number().int()),
  state: z.string().regex(/^[A-Z]{2}$/),
  office: z.enum(["H", "S", "G", "P"]),
  dist: decimal,
  type: z.enum(["G", "S"]),
  party: z.string(),
  party_formal: z.string(),
  name_snyder: z.string(),
  candidatevotes: decimal,
  totalvotes: decimal,
  won: decimal,
  runoff: decimal,
});

type CksRow = z.infer<typeof RowSchema>;

export type CksOffice = "H" | "S" | "G";

const PARTY: Readonly<Record<string, { party: Party; label: string }>> = {
  D: { party: "democratic", label: "Democratic" },
  R: { party: "republican", label: "Republican" },
  I: { party: "independent", label: "Independent" },
  NPA: { party: "independent", label: "No party affiliation" },
  Lbt: { party: "other", label: "Libertarian" },
  Grn: { party: "other", label: "Green" },
};

const partyOf = (row: CksRow): { party: Party; label: string } =>
  PARTY[row.party] ?? { party: "other", label: row.party_formal.trim() || row.party.trim() };

// "DONOVAN, CHUCK, JR." → "CHUCK DONOVAN, JR.": first name first, like the MEDSL files.
export const firstNameFirst = (name: string): string => {
  const [last, first, ...suffix] = name.split(",").map((part) => part.trim());
  if (first === undefined || first === "" || last === undefined) return name.trim();
  return [`${first} ${last}`, ...suffix].join(", ");
};

const toLine = (row: CksRow): CandidateLine => ({
  name: firstNameFirst(row.name_snyder),
  ...partyOf(row),
  votes: row.candidatevotes,
  won: row.won === 1,
});

const toElection = (rows: readonly CksRow[], first: CksRow): PastElection => {
  const lines = combineLines(rows.filter((row) => isCandidateName(row.name_snyder)).map(toLine));
  const uncounted = rows
    .filter((row) => !isCandidateName(row.name_snyder))
    .reduce((sum, row) => sum + (row.candidatevotes ?? 0), 0);
  const totalVotes =
    first.totalvotes === undefined || first.totalvotes <= 0 ? undefined : first.totalvotes;
  const hasWinner = lines.some((line) => line.won);
  const senateClass = first.office === "S" ? first.dist : undefined;
  return {
    year: first.year,
    ...(first.type === "S" ? { special: true as const } : {}),
    ...(rows.some((row) => row.runoff === 1) ? { runoff: true as const } : {}),
    ...(senateClass === 1 || senateClass === 2 || senateClass === 3 ? { senateClass } : {}),
    ...(totalVotes === undefined ? {} : { totalVotes }),
    ...listCandidates(lines, uncounted, totalVotes),
    outcome: outcomeOf(hasWinner, lines.length),
    source: "cks-candidates",
  };
};

const outcomeOf = (hasWinner: boolean, candidates: number): PastElection["outcome"] => {
  if (!hasWinner) return "no-winner";
  return candidates === 1 ? "unopposed" : "won";
};

// House seats are "PA-07"; a state's only seat is "WY-AL" (the source numbers it 1 or 0).
const houseSeat = (row: CksRow, seatsInState: number): string =>
  seatsInState <= 1 || row.dist === undefined || row.dist === 0
    ? `${row.state}-AL`
    : `${row.state}-${String(row.dist).padStart(2, "0")}`;

// The regular election whose district lines a race was held on. A special fills a vacancy in
// the sitting Congress, so it uses the lines of the regular election before it (odd-year
// specials have no regular election that year at all).
export const linesYear = (year: number, special: boolean): number => {
  if (!special) return year;
  return year % 2 === 0 ? year - 2 : year - 1;
};

export const cksElections = (rows: readonly Row[], office: CksOffice): SeatElection[] => {
  const parsed = rows.map((row, index) => {
    const result = RowSchema.safeParse(row);
    if (!result.success) throw new Error(`CKS row ${index + 2}: ${result.error.message}`);
    return result.data;
  });
  const mine = parsed.filter((row) => row.office === office);
  // Districts per state and year, from that year's regular elections.
  const districts = new Map<string, Set<number>>();
  for (const row of mine.filter((entry) => entry.type === "G")) {
    const key = `${row.year}|${row.state}`;
    districts.set(key, (districts.get(key) ?? new Set()).add(row.dist ?? 0));
  }
  // Seats in the state on the lines the race used, or in the race's own year when the dataset
  // starts after those lines were drawn (specials in 2006).
  const seatsFor = (row: CksRow) =>
    (
      districts.get(`${linesYear(row.year, row.type === "S")}|${row.state}`) ??
      districts.get(`${row.year}|${row.state}`)
    )?.size ?? 1;
  const contests = new Map<string, CksRow[]>();
  for (const row of mine) {
    const key = `${row.year}|${row.state}|${row.dist ?? ""}|${row.type}`;
    contests.set(key, [...(contests.get(key) ?? []), row]);
  }
  return [...contests.values()].flatMap((contestRows) => {
    const first = contestRows[0];
    if (first === undefined) return [];
    const seat = office === "H" ? houseSeat(first, seatsFor(first)) : first.state;
    return [{ seat, election: toElection(contestRows, first) }];
  });
};
