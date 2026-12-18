import type { PastResult } from "@/lib/history/seat.ts";
import type { RaceKey } from "@/lib/races/types.ts";

// The last election for the same seat, to set beside a live race (E-19). Only Senate and
// governor races are compared (DECISIONS D-30): several states redrew their House districts for
// 2026 and the datasets don't say which districts changed, so a House district's 2024 result
// may be for a different area. A Senate special fills a seat out of its usual cycle, and the
// race data doesn't say which class it is, so specials aren't compared either.

export type PreviousElection =
  | { kind: "found"; result: PastResult }
  | { kind: "not-compared"; reason: "house-lines" | "special" }
  // The seat has no earlier election in the datasets.
  | { kind: "none" };

// Senate classes rotate every six years: class 1 was elected in 2024, class 2 in 2026, class 3
// in 2028 (and every six years either side).
const SENATE_CLASS_BY_CYCLE: Readonly<Record<number, 1 | 2 | 3>> = { 2: 1, 4: 2, 0: 3 };

export const senateClassOf = (year: number): 1 | 2 | 3 | undefined =>
  SENATE_CLASS_BY_CYCLE[year % 6];

const sameSeat = (result: PastResult, key: RaceKey, year: number): boolean => {
  if (key.office !== "senate") return true;
  return result.senateClass === senateClassOf(year);
};

// Newest first; within a year a runoff comes before its first round, since the runoff decided
// the seat.
const newestFirst = (a: PastResult, b: PastResult): number =>
  b.year - a.year || Number(b.runoff) - Number(a.runoff);

export const previousElection = (
  results: readonly PastResult[],
  key: RaceKey,
  year: number,
): PreviousElection => {
  if (key.office === "house") return { kind: "not-compared", reason: "house-lines" };
  if (key.special) return { kind: "not-compared", reason: "special" };
  const [latest] = results
    .filter((result) => result.year < year && sameSeat(result, key, year))
    .toSorted(newestFirst);
  return latest === undefined ? { kind: "none" } : { kind: "found", result: latest };
};
