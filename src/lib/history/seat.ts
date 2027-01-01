import type {
  DatasetId,
  HistoryOffice,
  PastCandidate as StoredCandidate,
  PastElection as StoredElection,
} from "@/lib/history/schema.ts";
import { displayName } from "@/lib/history/names.ts";
import { displayPartyLabel } from "@/lib/history/party-label.ts";
import { stateByPostal } from "@/lib/geo/states.ts";
import type { Party, RaceKey } from "@/lib/races/types.ts";

// A seat's past results in Electa's own vocabulary: what /races/history/<seat> shows. The stored
// files (schema.ts) keep only what the sources say; shares, margins and district-line cycles are
// derived here, so they can't disagree with the votes.

type SenateClass = NonNullable<StoredElection["senateClass"]>;

type PastCandidate = {
  name: string;
  party: Party;
  partyLabel: string;
  votes?: number;
  // Share of the race's total votes, 0–100, when both are reported.
  share?: number;
  winner: boolean;
};

type PastOutcome =
  | { kind: "won"; winner: PastCandidate; runnerUp: PastCandidate; marginPoints?: number }
  | { kind: "unopposed"; winner: PastCandidate }
  // Elected outright in an open primary the dataset doesn't carry, so there is no count.
  | { kind: "primary-not-included"; winner: PastCandidate }
  // A first round whose runoff the dataset doesn't carry.
  | { kind: "runoff-not-included" }
  // The source records no winner (a result that was never certified, for example).
  | { kind: "no-winner" };

export type PastResult = {
  year: number;
  special: boolean;
  runoff: boolean;
  senateClass?: SenateClass;
  totalVotes?: number;
  otherVotes?: number;
  // Most votes first.
  candidates: readonly PastCandidate[];
  outcome: PastOutcome;
  source: DatasetId;
  sourceName?: string;
  sourceUrl?: string;
};

export type SeatRef = {
  office: HistoryOffice;
  state: string;
  // "PA" for statewide offices; "PA-07" or "WY-AL" for House seats.
  seat: string;
};

const SEAT = /^(senate|governor|house)-([A-Z]{2})(?:-(\d{2}|AL))?$/;

const isOffice = (value: string | undefined): value is HistoryOffice =>
  value === "senate" || value === "governor" || value === "house";

// "senate-PA", "governor-PA", "house-PA-07", "house-WY-AL" → the seat; anything else undefined.
export const parseSeatSlug = (slug: string): SeatRef | undefined => {
  const match = SEAT.exec(slug);
  const office = match?.[1];
  const state = match?.[2];
  if (!isOffice(office) || state === undefined || stateByPostal(state) === undefined)
    return undefined;
  const district = match?.[3];
  if ((office === "house") !== (district !== undefined)) return undefined;
  return { office, state, seat: district === undefined ? state : `${state}-${district}` };
};

export const seatSlug = (office: HistoryOffice, seat: string): string => `${office}-${seat}`;

// A live race's seat as the history files key it: "PA" statewide, "PA-07" or "WY-AL" for House.
export const seatKeyOf = (key: RaceKey): string => {
  if (key.office !== "house") return key.state;
  const district =
    key.district === undefined || key.district === 0 ? "AL" : String(key.district).padStart(2, "0");
  return `${key.state}-${district}`;
};

// The history page for a race's seat, from the live race key.
export const historyHref = (key: RaceKey): string =>
  `/races/history/${seatSlug(key.office, seatKeyOf(key))}`;

const ORDINAL_SUFFIX: Readonly<Record<string, string>> = { one: "st", two: "nd", few: "rd" };
const ordinalRules = new Intl.PluralRules("en-US", { type: "ordinal" });
const ordinal = (n: number) => `${n}${ORDINAL_SUFFIX[ordinalRules.select(n)] ?? "th"}`;

export const seatTitle = (ref: SeatRef): string => {
  const state = stateByPostal(ref.state)?.name ?? ref.state;
  if (ref.office === "senate") return `${state} Senate seats`;
  if (ref.office === "governor") return `Governor of ${state}`;
  const district = ref.seat.slice(3);
  return district === "AL"
    ? `${state}'s at-large House seat`
    : `${state}'s ${ordinal(Number(district))} congressional district`;
};

const toCandidate = (stored: StoredCandidate, totalVotes: number | undefined): PastCandidate => ({
  name: displayName(stored.name),
  party: stored.party,
  partyLabel: displayPartyLabel(stored.label),
  winner: stored.won === true,
  ...(stored.votes === undefined ? {} : { votes: stored.votes }),
  ...(stored.votes === undefined || totalVotes === undefined || totalVotes === 0
    ? {}
    : { share: (stored.votes / totalVotes) * 100 }),
});

// The winner's lead over the runner-up, in points of the total vote.
const marginOf = (
  winner: PastCandidate,
  runnerUp: PastCandidate,
  totalVotes: number | undefined,
): number | undefined => {
  if (winner.votes === undefined || runnerUp.votes === undefined) return undefined;
  if (totalVotes === undefined || totalVotes === 0) return undefined;
  return ((winner.votes - runnerUp.votes) / totalVotes) * 100;
};

const outcomeOf = (
  stored: StoredElection["outcome"],
  candidates: readonly PastCandidate[],
  totalVotes: number | undefined,
): PastOutcome => {
  const winner = candidates.find((candidate) => candidate.winner);
  if (stored === "runoff-not-included") return { kind: "runoff-not-included" };
  if (winner === undefined || stored === "no-winner") return { kind: "no-winner" };
  if (stored === "primary-not-included") return { kind: "primary-not-included", winner };
  const runnerUp = candidates.find((candidate) => !candidate.winner);
  if (stored === "unopposed" || runnerUp === undefined) return { kind: "unopposed", winner };
  const marginPoints = marginOf(winner, runnerUp, totalVotes);
  return { kind: "won", winner, runnerUp, ...(marginPoints === undefined ? {} : { marginPoints }) };
};

export const toPastResult = (stored: StoredElection): PastResult => {
  const candidates = stored.candidates.map((candidate) =>
    toCandidate(candidate, stored.totalVotes),
  );
  return {
    year: stored.year,
    special: stored.special === true,
    runoff: stored.runoff === true,
    ...(stored.senateClass === undefined ? {} : { senateClass: stored.senateClass }),
    ...(stored.totalVotes === undefined ? {} : { totalVotes: stored.totalVotes }),
    ...(stored.otherVotes === undefined ? {} : { otherVotes: stored.otherVotes }),
    candidates,
    outcome: outcomeOf(stored.outcome, candidates, stored.totalVotes),
    source: stored.source,
    ...(stored.sourceName === undefined ? {} : { sourceName: stored.sourceName }),
    ...(stored.sourceUrl === undefined ? {} : { sourceUrl: stored.sourceUrl }),
  };
};

// The census whose district lines a House race was held on. Lines are redrawn after every
// census and first used in the next year ending in 2 (2012, 2022). A special fills a vacancy in
// the sitting Congress, so it uses the lines of the regular election before it: a 2012 special
// is on the 2000s lines. States can also redraw between censuses (by court order or new law);
// the datasets don't record those, so they aren't marked.
export const linesCensus = (result: Pick<PastResult, "year" | "special">): number => {
  const { year, special } = result;
  const regular = special ? year - 1 - (year % 2 === 0 ? 1 : 0) : year;
  return Math.floor((regular - 2) / 10) * 10;
};

// One block of a seat's history: a Senate class, the House district on one census's lines, or
// a governorship. Elections newest first.
export type SeatSection = {
  id: string;
  heading: string;
  note?: string;
  results: readonly PastResult[];
};

const yearSpan = (results: readonly PastResult[]) => {
  const years = results.map((result) => result.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? `${first}` : `${first}–${last}`;
};

const houseSections = (results: readonly PastResult[]): SeatSection[] => {
  const byCensus = new Map<number, PastResult[]>();
  for (const result of results) {
    const census = linesCensus(result);
    byCensus.set(census, [...(byCensus.get(census) ?? []), result]);
  }
  return [...byCensus.entries()]
    .toSorted(([a], [b]) => b - a)
    .map(([census, group]) => ({
      id: `lines-${census}`,
      heading: `District lines drawn after the ${census} census`,
      note: `Elections ${yearSpan(group)}`,
      results: group,
    }));
};

const CLASS_NOTE: Readonly<Record<SenateClass, string>> = {
  1: "Regular elections in 2024, 2018, 2012 and every six years before.",
  2: "Regular elections in 2026, 2020, 2014 and every six years before.",
  3: "Regular elections in 2028, 2022, 2016 and every six years before.",
};

const senateSections = (results: readonly PastResult[]): SeatSection[] => {
  const sections: SeatSection[] = ([1, 2, 3] as const).flatMap((senateClass) => {
    const group = results.filter((result) => result.senateClass === senateClass);
    return group.length === 0
      ? []
      : [
          {
            id: `class-${senateClass}`,
            heading: `Class ${senateClass} seat`,
            note: CLASS_NOTE[senateClass],
            results: group,
          },
        ];
  });
  const unclassed = results.filter((result) => result.senateClass === undefined);
  if (unclassed.length === 0) return sections;
  return [
    ...sections,
    {
      id: "class-not-recorded",
      heading: "Special elections without a recorded class",
      note: "The source doesn't say which of the state's two seats these specials filled.",
      results: unclassed,
    },
  ];
};

export const seatSections = (
  office: HistoryOffice,
  results: readonly PastResult[],
): SeatSection[] => {
  if (office === "house") return houseSections(results);
  if (office === "senate") return senateSections(results);
  return results.length === 0 ? [] : [{ id: "governor", heading: "Elections", results }];
};
