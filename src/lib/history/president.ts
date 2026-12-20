import { titleCase } from "@/lib/history/names.ts";
import {
  PresidentFileSchema,
  type StoredStateCandidate,
  type StoredStateResult,
} from "@/lib/history/president-schema.ts";
import type { Party } from "@/lib/races/types.ts";

// Past presidential results in Electa's vocabulary (E-22). The file holds each state's popular
// vote; shares, margins and national sums are derived here, so they can't disagree with it.
// Method (stated on the page): a share is a candidate's votes over all votes cast for anyone in
// that state (over- and undervotes excluded, as MEDSL counts them); the margin is the leader's
// share minus the runner-up's; the national figures are sums of the state counts.

type PresidentCandidate = {
  name: string;
  party: Party;
  partyLabel: string;
  votes: number;
  // 0–100 of the state's (or the nation's) total.
  share: number;
};

export type StatePresidentResult = {
  state: string;
  totalVotes: number;
  otherVotes: number;
  // Most votes first.
  candidates: readonly PresidentCandidate[];
  // Leader minus runner-up, in points; undefined with a single candidate listed.
  marginPoints?: number;
};

export type PresidentYear = {
  year: number;
  states: readonly StatePresidentResult[];
};

export type PresidentHistory =
  | { ok: true; years: readonly PresidentYear[] }
  | { ok: false; reason: "missing" | "schema" };

// The dataset prints "Democrat"; Electa says "Democratic" as on its race pages. Other parties
// keep the source's label.
const partyLabelOf = (stored: StoredStateCandidate): string => {
  if (stored.party === "democratic") return "Democratic";
  if (stored.party === "republican") return "Republican";
  return stored.label;
};

const shareOf = (votes: number, total: number): number => (total === 0 ? 0 : (votes / total) * 100);

const toStateResult = (state: string, stored: StoredStateResult): StatePresidentResult => {
  const candidates = stored.candidates.map((candidate) => ({
    name: titleCase(candidate.name),
    party: candidate.party,
    partyLabel: partyLabelOf(candidate),
    votes: candidate.votes,
    share: shareOf(candidate.votes, stored.totalVotes),
  }));
  const [leader, runnerUp] = candidates;
  return {
    state,
    totalVotes: stored.totalVotes,
    otherVotes: stored.otherVotes ?? 0,
    candidates,
    ...(leader === undefined || runnerUp === undefined
      ? {}
      : { marginPoints: leader.share - runnerUp.share }),
  };
};

// The text of public/history/president.json. Invalid JSON or a schema failure is "schema",
// never partial data. Years newest first.
export const parsePresidentHistory = (text: string): PresidentHistory => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: "schema" };
  }
  const parsed = PresidentFileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "schema" };
  const years = Object.entries(parsed.data.years)
    .map(([year, states]) => ({
      year: Number(year),
      states: Object.entries(states).map(([state, stored]) => toStateResult(state, stored)),
    }))
    .toSorted((a, b) => b.year - a.year);
  return { ok: true, years };
};

// Each candidate's votes summed over the states. A candidate below the listing share in a state
// (1%) is counted in that state's "other" votes, so only candidates with at least 1% nationally
// are listed; everyone else is summed into `otherVotes`.
export type NationalTotals = {
  totalVotes: number;
  otherVotes: number;
  candidates: readonly PresidentCandidate[];
};

const NATIONAL_LISTED_SHARE = 1;

export const nationalTotals = (year: PresidentYear): NationalTotals => {
  const totalVotes = year.states.reduce((sum, state) => sum + state.totalVotes, 0);
  const byName = new Map<string, Omit<PresidentCandidate, "share">>();
  for (const state of year.states)
    for (const candidate of state.candidates) {
      const seen = byName.get(candidate.name);
      byName.set(candidate.name, {
        name: candidate.name,
        party: seen?.party ?? candidate.party,
        partyLabel: seen?.partyLabel ?? candidate.partyLabel,
        votes: (seen?.votes ?? 0) + candidate.votes,
      });
    }
  const all = [...byName.values()]
    .map((candidate) => ({ ...candidate, share: shareOf(candidate.votes, totalVotes) }))
    .toSorted((a, b) => b.votes - a.votes);
  const listed = all.filter(
    (candidate, index) => index < 2 || candidate.share >= NATIONAL_LISTED_SHARE,
  );
  const listedVotes = listed.reduce((sum, candidate) => sum + candidate.votes, 0);
  return { totalVotes, otherVotes: totalVotes - listedVotes, candidates: listed };
};

// One state's result in every year, newest first.
export const stateResults = (
  years: readonly PresidentYear[],
  state: string,
): { year: number; result: StatePresidentResult }[] =>
  years.flatMap((year) => {
    const result = year.states.find((entry) => entry.state === state);
    return result === undefined ? [] : [{ year: year.year, result }];
  });
