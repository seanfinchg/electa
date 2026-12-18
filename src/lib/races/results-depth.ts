import { orderedCandidates } from "@/lib/races/candidate-order.ts";
import type { Candidate, Race } from "@/lib/races/types.ts";

// The numbers behind one race's count: votes counted, how much of the expected vote that is,
// what's left, and the size of the lead. Everything is the source's figure except two derived
// ones (DECISIONS D-20), each with its method published on the page:
// - votes counted: the sum of every candidate's reported votes;
// - votes remaining: counted ÷ the source's estimate of the share of expected vote counted,
//   minus counted, rounded to two significant figures so it isn't read as an exact count.
// When an input is missing the figure is missing; nothing is filled in.

export const COUNTED_METHOD = "Sum of the votes reported for every candidate.";

export const REMAINING_METHOD =
  "Votes counted divided by the source's estimate of the share of the expected vote counted, " +
  "minus the votes counted, rounded to two significant figures. It is only as good as that " +
  "estimate, and late or provisional ballots can change it.";

export type Remaining =
  // The source has no estimate of the expected vote, or nothing is counted yet to scale from.
  | { kind: "unknown" }
  // The source estimates all the expected vote is counted.
  | { kind: "none-expected" }
  | { kind: "estimated"; remaining: number; expectedTotal: number };

// Just what the count needs, so stored snapshots work too.
type Counted = { name: string; votes?: number | undefined; percent?: number | undefined };

export type Lead<C extends Counted = Candidate> = {
  leader: C;
  runnerUp: C;
  // Difference in the source's shares; undefined when it gives no shares.
  points?: number;
  // Difference in reported votes; undefined when it gives no counts.
  votes?: number;
};

export type ResultsDepth = {
  counted?: number;
  // 0–100, the source's estimate.
  percentExpected?: number;
  remaining: Remaining;
  // Undefined until two candidates have votes.
  lead?: Lead;
};

// Two significant figures: 1,234,567 → 1,200,000; 48,213 → 48,000; 7 → 7.
export const roundToSignificant = (value: number, digits = 2): number => {
  if (value === 0) return 0;
  const scale = 10 ** (Math.floor(Math.log10(Math.abs(value))) + 1 - digits);
  return scale < 1 ? Math.round(value) : Math.round(value / scale) * scale;
};

export const countedVotes = (candidates: readonly Counted[]): number | undefined => {
  if (candidates.length === 0) return undefined;
  let total = 0;
  for (const candidate of candidates) {
    if (candidate.votes === undefined) return undefined;
    total += candidate.votes;
  }
  return total;
};

export const remainingVotes = (counted?: number, percentExpected?: number): Remaining => {
  if (percentExpected === undefined || counted === undefined) return { kind: "unknown" };
  if (percentExpected >= 100) return { kind: "none-expected" };
  if (percentExpected <= 0 || counted === 0) return { kind: "unknown" };
  const expectedTotal = (counted * 100) / percentExpected;
  return {
    kind: "estimated",
    remaining: roundToSignificant(expectedTotal - counted),
    expectedTotal: roundToSignificant(expectedTotal),
  };
};

// The top two in the stated candidate order. No lead before anyone has a vote.
export const leadOf = <C extends Counted>(candidates: readonly C[]): Lead<C> | undefined => {
  const [leader, runnerUp] = orderedCandidates(candidates);
  if (leader === undefined || runnerUp === undefined || (leader.votes ?? 0) === 0) return undefined;
  const points =
    leader.percent === undefined || runnerUp.percent === undefined
      ? undefined
      : Math.max(leader.percent - runnerUp.percent, 0);
  const votes =
    leader.votes === undefined || runnerUp.votes === undefined
      ? undefined
      : leader.votes - runnerUp.votes;
  return {
    leader,
    runnerUp,
    ...(points === undefined ? {} : { points }),
    ...(votes === undefined ? {} : { votes }),
  };
};

export const resultsDepth = (race: Race): ResultsDepth => {
  const counted = countedVotes(race.candidates);
  const lead = leadOf(race.candidates);
  return {
    ...(counted === undefined ? {} : { counted }),
    ...(race.percentReporting === undefined ? {} : { percentExpected: race.percentReporting }),
    remaining: remainingVotes(counted, race.percentReporting),
    ...(lead === undefined ? {} : { lead }),
  };
};

// How far along the result is, in words that keep reported, projected and certified apart
// (.claude/rules/neutrality.md). No connected source reports certification yet.
const NOT_CERTIFIED = "The votes are reported counts, not certified results.";

export const resultStage = (race: Race): string => {
  const { status } = race;
  if (status.kind === "called") {
    return `Projected winner: ${status.call.winner.name}, called by ${status.call.caller}. ${NOT_CERTIFIED}`;
  }
  if (status.kind === "runoff") return `Headed to a runoff, per ${status.caller}. ${NOT_CERTIFIED}`;
  return `No projection yet. ${NOT_CERTIFIED}`;
};
