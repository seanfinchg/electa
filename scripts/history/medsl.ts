// MIT Election Data and Science Lab's Senate file (1976–2024): one row per candidate per party
// line, votes only. MEDSL records no winner column, so the winner is the candidate with the most
// votes in the general, which is how Senate seats are decided, with two exceptions handled here: a general that went to a runoff the file doesn't include (stage
// "pre") gets no winner, and a contest whose only votes are MEDSL's "1" placeholder is unopposed.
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

const flag = z.string().transform((value) => value.trim().toUpperCase() === "TRUE");
const count = z.string().transform((value, context) => {
  const parsed = Number(value);
  if (value.trim() === "" || !Number.isFinite(parsed)) {
    context.addIssue({ code: "custom", message: `not a number: "${value}"` });
    return z.NEVER;
  }
  return Math.round(parsed);
});

export const RowSchema = z.object({
  year: count,
  state_po: z.string().regex(/^[A-Z]{2}$/),
  candidate: z.string(),
  party_detailed: z.string(),
  party_simplified: z.string(),
  writein: flag,
  candidatevotes: count,
  totalvotes: count,
});

const SenateRowSchema = RowSchema.extend({ stage: z.string(), special: flag });

export type MedslRow = z.infer<typeof RowSchema>;
type SenateRow = z.infer<typeof SenateRowSchema>;

// The simplified column is the main signal; a few major-party rows are coded OTHER there but
// named plainly in the detailed column ("REPUBLICAN (NOT IDENTIFIED ON BALLOT)", "DEMOCRATIC").
const partyOf = (row: MedslRow): Party => {
  const simplified = row.party_simplified.trim().toUpperCase();
  const detailed = row.party_detailed.trim().toUpperCase();
  if (simplified === "DEMOCRAT" || /^DEMOCRAT(IC)?( \(|$)/.test(detailed)) return "democratic";
  if (simplified === "REPUBLICAN" || /^REPUBLICAN( \(|$)/.test(detailed)) return "republican";
  return detailed.includes("INDEPENDENT") ? "independent" : "other";
};

export const toLine = (row: MedslRow): CandidateLine => ({
  name: row.candidate,
  party: partyOf(row),
  label: titleCase(row.party_detailed.trim() || row.party_simplified.trim() || "None given"),
  votes: row.candidatevotes,
  won: false,
});

const groupBy = <T>(rows: readonly T[], key: (row: T) => string): T[][] => {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return [...groups.values()];
};

type Contest = {
  rows: readonly MedslRow[];
  year: number;
  special: boolean;
  // A first round whose runoff the file doesn't include.
  wentToRunoff: boolean;
  // The contest is the runoff itself.
  isRunoff: boolean;
  source: PastElection["source"];
};

const toElection = (contest: Contest): PastElection => {
  const real = contest.rows.filter((row) => isCandidateName(row.candidate));
  const uncounted = contest.rows
    .filter((row) => !isCandidateName(row.candidate))
    .reduce((sum, row) => sum + row.candidatevotes, 0);
  const reported = contest.rows[0]?.totalvotes ?? 0;
  // MEDSL marks an unopposed race it has no count for with 1 vote and a total of 1.
  const placeholder = reported <= 1;
  const totalVotes = placeholder ? undefined : reported;
  const lines = combineLines(
    real.map((row) => ({ ...toLine(row), votes: placeholder ? undefined : row.candidatevotes })),
  );
  const outcome = outcomeOf(contest.wentToRunoff, lines.length);
  const decided = outcome === "won" || outcome === "unopposed";
  const marked = lines.map((line, index) => ({ ...line, won: decided && index === 0 }));
  return {
    year: contest.year,
    ...(contest.special ? { special: true as const } : {}),
    ...(contest.isRunoff ? { runoff: true as const } : {}),
    ...(totalVotes === undefined ? {} : { totalVotes }),
    ...listCandidates(marked, placeholder ? 0 : uncounted, totalVotes),
    outcome,
    source: contest.source,
  };
};

const outcomeOf = (wentToRunoff: boolean, candidates: number): PastElection["outcome"] => {
  if (wentToRunoff) return "runoff-not-included";
  if (candidates === 0) return "no-winner";
  return candidates === 1 ? "unopposed" : "won";
};

export const parseRows = <S extends z.ZodType>(rows: readonly Row[], schema: S): z.infer<S>[] =>
  rows.map((row, index) => {
    const parsed = schema.safeParse(row);
    if (!parsed.success) throw new Error(`MEDSL row ${index + 2}: ${parsed.error.message}`);
    return parsed.data;
  });

const stageOf = (row: SenateRow) => row.stage.trim().toLowerCase();
const race = (row: SenateRow) => `${row.year}|${row.state_po}|${row.special}`;

// Senate generals before `beforeYear` (later years come from the Cha–Kuriwaki–Snyder file, which
// records winners and runoffs). Senate classes are filled in afterwards (build-history.ts).
// Stages: "gen" is the deciding round; "pre" is a first round that went to a runoff. When both
// exist, "gen" is that runoff and replaces the first round, as in the Cha–Kuriwaki–Snyder file.
export const medslSenate = (rows: readonly Row[], beforeYear: number): SeatElection[] => {
  const parsed = parseRows(rows, SenateRowSchema).filter((row) => row.year < beforeYear);
  const firstRounds = new Set(parsed.filter((row) => stageOf(row) === "pre").map(race));
  const deciding = new Set(parsed.filter((row) => stageOf(row) === "gen").map(race));
  return groupBy(parsed, (row) => `${race(row)}|${stageOf(row)}`).flatMap((contestRows) => {
    const first = contestRows[0];
    if (first === undefined) return [];
    const stage = stageOf(first);
    const isGeneral = stage === "gen";
    const isUnresolvedFirstRound = stage === "pre" && !deciding.has(race(first));
    if (!isGeneral && !isUnresolvedFirstRound) return [];
    return [
      {
        seat: first.state_po,
        election: toElection({
          rows: contestRows,
          year: first.year,
          special: first.special,
          wentToRunoff: isUnresolvedFirstRound,
          isRunoff: isGeneral && firstRounds.has(race(first)),
          source: "medsl-senate",
        }),
      },
    ];
  });
};
