import { senateClassOf } from "@/lib/history/previous.ts";
import type { HistoryOffice } from "@/lib/history/schema.ts";
import { linesCensus, type PastResult } from "@/lib/history/seat.ts";
import { winnerParty } from "@/lib/history/state-summary.ts";
import type { Party } from "@/lib/races/types.ts";

// How seats moved from one election to the next (E-23), derived from the E-15 history files.
// Method (DECISIONS D-20, stated on the page): a seat's margin is the top Democratic candidate's
// share of all votes minus the top Republican's, in points; its shift is this election's margin
// minus the previous regular election's for the same seat. Positive margins and shifts are
// toward Democrats, negative toward Republicans. Only regular general elections are compared:
// specials fill a seat out of its cycle and runoffs are a different electorate.

export type NotComparedReason =
  // The seat has no earlier regular election in the datasets.
  | "no-previous"
  // A House district whose lines were redrawn after a census between the two elections.
  | "lines-changed"
  // One of the two elections had no Democrat or no Republican with a vote count.
  | "not-two-party";

export type SeatShift = {
  seat: string;
  current: PastResult;
  previous?: PastResult;
  comparison:
    | { kind: "compared"; fromMargin: number; toMargin: number; shift: number }
    | { kind: "not-compared"; reason: NotComparedReason; currentMargin?: number };
};

export type ShiftSummary = {
  compared: number;
  towardDemocrats: number;
  towardRepublicans: number;
  // The middle shift of the compared seats, each seat counted once (not weighted by votes).
  medianShift?: number;
};

// Shifts smaller than this round to 0.0 on screen, so they count as unchanged.
const UNCHANGED_BELOW = 0.05;

// Democratic minus Republican share of all votes, in points; undefined unless both parties have
// a candidate with a vote count and the total is known.
export const partyMargin = (result: PastResult): number | undefined => {
  const total = result.totalVotes;
  if (total === undefined || total === 0) return undefined;
  const dem = result.candidates.find((candidate) => candidate.party === "democratic");
  const rep = result.candidates.find((candidate) => candidate.party === "republican");
  if (dem?.votes === undefined || rep?.votes === undefined) return undefined;
  return ((dem.votes - rep.votes) / total) * 100;
};

const isRegular = (result: PastResult) => !result.special && !result.runoff;

// The seat's regular general election in a year (for the Senate, the class up that year).
const regularIn = (
  results: readonly PastResult[],
  office: HistoryOffice,
  year: number,
): PastResult | undefined =>
  results.find(
    (result) =>
      result.year === year &&
      isRegular(result) &&
      (office !== "senate" || result.senateClass === senateClassOf(year)),
  );

const previousRegular = (
  results: readonly PastResult[],
  office: HistoryOffice,
  year: number,
): PastResult | undefined => {
  if (office === "senate") return regularIn(results, office, year - 6);
  if (office === "house") return regularIn(results, office, year - 2);
  return results
    .filter((result) => result.year < year && isRegular(result))
    .toSorted((a, b) => b.year - a.year)[0];
};

const compare = (
  current: PastResult,
  previous: PastResult | undefined,
  office: HistoryOffice,
): SeatShift["comparison"] => {
  const currentMargin = partyMargin(current);
  const withMargin = currentMargin === undefined ? {} : { currentMargin };
  if (previous === undefined) return { kind: "not-compared", reason: "no-previous", ...withMargin };
  if (office === "house" && linesCensus(previous) !== linesCensus(current))
    return { kind: "not-compared", reason: "lines-changed", ...withMargin };
  const fromMargin = partyMargin(previous);
  if (fromMargin === undefined || currentMargin === undefined)
    return { kind: "not-compared", reason: "not-two-party", ...withMargin };
  return {
    kind: "compared",
    fromMargin,
    toMargin: currentMargin,
    shift: currentMargin - fromMargin,
  };
};

// Every seat with a regular election in `year`, sorted by seat id (alphabetical by state, then
// district number).
export const officeShifts = (
  seats: Readonly<Record<string, readonly PastResult[]>>,
  office: HistoryOffice,
  year: number,
): SeatShift[] =>
  Object.entries(seats)
    .flatMap(([seat, results]) => {
      const current = regularIn(results, office, year);
      if (current === undefined) return [];
      const previous = previousRegular(results, office, year);
      return [
        {
          seat,
          current,
          ...(previous === undefined ? {} : { previous }),
          comparison: compare(current, previous, office),
        },
      ];
    })
    .toSorted((a, b) => a.seat.localeCompare(b.seat));

// Years with at least one compared seat, newest first.
export const shiftYears = (
  seats: Readonly<Record<string, readonly PastResult[]>>,
  office: HistoryOffice,
): number[] => {
  const years = new Set(
    Object.values(seats).flatMap((results) =>
      results.filter((result) => isRegular(result)).map((result) => result.year),
    ),
  );
  return [...years]
    .filter((year) =>
      officeShifts(seats, office, year).some((shift) => shift.comparison.kind === "compared"),
    )
    .toSorted((a, b) => b - a);
};

const median = (values: readonly number[]): number | undefined => {
  if (values.length === 0) return undefined;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle];
  const lower = sorted[middle - 1];
  if (upper === undefined) return undefined;
  return sorted.length % 2 === 1 || lower === undefined ? upper : (upper + lower) / 2;
};

export const summarizeShifts = (shifts: readonly SeatShift[]): ShiftSummary => {
  const values = shifts.flatMap((shift) =>
    shift.comparison.kind === "compared" ? [shift.comparison.shift] : [],
  );
  const medianShift = median(values);
  return {
    compared: values.length,
    towardDemocrats: values.filter((value) => value >= UNCHANGED_BELOW).length,
    towardRepublicans: values.filter((value) => value <= -UNCHANGED_BELOW).length,
    ...(medianShift === undefined ? {} : { medianShift }),
  };
};

const onePlace = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// "D+5.2", "R+0.3", or "Even" when it rounds to 0.0.
export const marginText = (margin: number): string => {
  if (Math.abs(margin) < UNCHANGED_BELOW) return "Even";
  return `${margin > 0 ? "D" : "R"}+${onePlace.format(Math.abs(margin))}`;
};

// "6.5 points toward Republicans", or "No change" when it rounds to 0.0.
export const shiftText = (shift: number): string => {
  if (Math.abs(shift) < UNCHANGED_BELOW) return "No change";
  const size = onePlace.format(Math.abs(shift));
  return `${size} ${size === "1.0" ? "point" : "points"} toward ${shift > 0 ? "Democrats" : "Republicans"}`;
};

export const NOT_COMPARED_TEXT: Readonly<Record<NotComparedReason, string>> = {
  "no-previous": "No earlier election for this seat in the data",
  "lines-changed": "District lines were redrawn after a census since the last election",
  "not-two-party": "One of the two elections had no Democrat or no Republican with a vote count",
};

// A seat whose winning party changed since its previous regular election (E-34). Seats with no
// earlier election, or House districts on new census lines, can't change hands: they aren't the
// same seat. Races without a recorded winner are left out.
export type PartyFlip = { seat: string; from: Party; to: Party; previousYear: number };

export const partyFlips = (shifts: readonly SeatShift[]): PartyFlip[] =>
  shifts.flatMap(({ seat, current, previous, comparison }) => {
    if (previous === undefined) return [];
    if (comparison.kind === "not-compared" && comparison.reason === "lines-changed") return [];
    const from = winnerParty(previous);
    const to = winnerParty(current);
    if (from === undefined || to === undefined || from === to) return [];
    return [{ seat, from, to, previousYear: previous.year }];
  });
