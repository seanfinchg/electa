import type { DetailCandidate } from "@/lib/races/race-detail.ts";
import type { PastResult } from "@/lib/history/seat.ts";

// Text and bar data for one past election on a seat's history page.

const points = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const pointsText = (value: number) => {
  const text = points.format(value);
  return text === "1" ? "1 point" : `${text} points`;
};

export const resultHeading = (result: PastResult): string =>
  [String(result.year), result.special ? "special" : "", result.runoff ? "runoff" : ""]
    .filter((part) => part !== "")
    .join(" ");

export const outcomeText = (result: PastResult): string => {
  const { outcome } = result;
  if (outcome.kind === "runoff-not-included")
    return "Went to a runoff that this dataset doesn't include, so no winner is shown";
  if (outcome.kind === "no-winner") return "The source records no winner for this race";
  const who = `${outcome.winner.name} (${outcome.winner.partyLabel})`;
  if (outcome.kind === "unopposed") return `Won by ${who}, with no opponent listed`;
  if (outcome.kind === "primary-not-included")
    return `Won by ${who} in Louisiana's open primary, which this dataset doesn't include, so there is no vote count`;
  return outcome.marginPoints === undefined
    ? `Won by ${who}`
    : `Won by ${who}, ${pointsText(outcome.marginPoints)} ahead of ${outcome.runnerUp.name}`;
};

// The shape CandidateBars draws. Past candidates have no incumbency in these datasets.
export const barCandidates = (result: PastResult): DetailCandidate[] =>
  result.candidates.map((candidate) => ({
    name: candidate.name,
    party: candidate.party,
    partyLabel: candidate.partyLabel,
    incumbent: false,
    winner: candidate.winner,
    ...(candidate.votes === undefined ? {} : { votes: candidate.votes }),
    ...(candidate.share === undefined ? {} : { percent: candidate.share }),
  }));
