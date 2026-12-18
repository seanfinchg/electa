import type { PreviousElection } from "@/lib/history/previous.ts";
import { OFFICE_TITLE } from "@/app/map/[office]/map-view.ts";
import { ELECTIONS, type ElectionId } from "@/lib/elections.ts";
import type { Candidate, Office, Race } from "@/lib/races/types.ts";

// What the race page needs from a race id and a race: which office's results hold it, its
// title, the candidates in a stated order, and its call in words.

const OFFICES: readonly Office[] = ["senate", "governor", "house"];

const isElectionId = (value: string): value is ElectionId => Object.hasOwn(ELECTIONS, value);

// "2026-general-house-PA-07" → the 2026 general's House results. Only the election and office
// are read here; the race itself is found by its full id in that office's results, so a made-up
// id never matches a race.
export const parseRaceId = (id: string): { election: ElectionId; office: Office } | undefined => {
  for (const office of OFFICES) {
    const marker = `-${office}-`;
    const at = id.indexOf(marker);
    if (at <= 0) continue;
    const election = id.slice(0, at);
    if (isElectionId(election)) return { election, office };
  }
  return undefined;
};

export const findRace = (races: readonly Race[], id: string): Race | undefined =>
  races.find((race) => race.id === id);

// civicAPI names statewide races by state ("Florida") and House races in full ("Alaska's
// At-large Congressional District").
export const raceTitle = (race: Race): string => {
  const base =
    race.key.office === "house" ? race.name : `${race.name} ${OFFICE_TITLE[race.key.office]}`;
  return race.key.special ? `${base} (special)` : base;
};

export const CANDIDATE_ORDER =
  "Candidates are listed by votes counted, most first; candidates with the same count are listed alphabetically.";

export const orderedCandidates = (candidates: readonly Candidate[]): Candidate[] =>
  candidates.toSorted(
    (a, b) => (b.votes ?? 0) - (a.votes ?? 0) || a.name.localeCompare(b.name, "en-US"),
  );

// The call in a sentence. The status chip names the caller; civicAPI publishes no call time
// (DECISIONS D-24), so the page gives the data's update time instead.
export const callDetail = (race: Race): string => {
  const { status } = race;
  if (status.kind === "called") {
    const { winner } = status.call;
    return `${winner.name} (${winner.partyLabel}) is the projected winner.`;
  }
  if (status.kind === "runoff") {
    const names = status.between.map((candidate) => candidate.name).join(" and ");
    return `No candidate won outright. Advancing to a runoff: ${names}.`;
  }
  return "No call has been made in this race yet.";
};

// Why a race has no previous election beside it, in plain words (DECISIONS D-30).
export const noComparisonText = (
  previous: Exclude<PreviousElection, { kind: "found" }>,
): string => {
  if (previous.kind === "none")
    return "The datasets Electa uses have no earlier election for this seat.";
  return previous.reason === "house-lines"
    ? "Several states redrew their House districts for 2026, and the datasets don't say which districts changed, so this district's earlier results may cover a different area. They aren't compared here."
    : "A special election fills a seat outside its usual cycle, so it isn't compared with an earlier one here.";
};

export const electionYear = (date: string): number => Number(date.slice(0, 4));
