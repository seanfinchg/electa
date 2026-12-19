import type { HistoryOffice } from "@/lib/history/schema.ts";
import type { PastResult } from "@/lib/history/seat.ts";
import type { Party } from "@/lib/races/types.ts";

// One state's seats at a glance (E-33): the latest result for each Senate seat, the governorship
// and every House district, from the E-15 history files. Everything here is the source's own
// result; nothing is projected forward, so the page says "as of the last election in the data".

type Seats = Readonly<Record<string, readonly PastResult[]>>;

export type LatestSeat = {
  office: HistoryOffice;
  // History seat id: "PA" or "PA-07".
  seat: string;
  // Senate class when known, to tell the two Senate seats apart.
  senateClass?: 1 | 2 | 3;
  result: PastResult;
};

export type DelegationCount = { party: Party; seats: number };

export type StateSummary = {
  senate: readonly LatestSeat[];
  governor?: LatestSeat;
  // The House districts elected in the state's latest House election year, in district order.
  house: readonly LatestSeat[];
  houseYear?: number;
  // Winners of those districts by party, most seats first (then party name, for ties).
  delegation: readonly DelegationCount[];
};

// Newest first; in a year, the runoff (which decided the seat) before its first round.
const newestFirst = (a: PastResult, b: PastResult): number =>
  b.year - a.year || Number(b.runoff) - Number(a.runoff);

const latest = (results: readonly PastResult[]): PastResult | undefined =>
  results.toSorted(newestFirst)[0];

const latestSenate = (results: readonly PastResult[], state: string): LatestSeat[] =>
  ([1, 2, 3] as const).flatMap((senateClass) => {
    const result = latest(results.filter((each) => each.senateClass === senateClass));
    return result === undefined ? [] : [{ office: "senate", seat: state, senateClass, result }];
  });

export const winnerParty = (result: PastResult): Party | undefined => {
  const { outcome } = result;
  return outcome.kind === "won" ||
    outcome.kind === "unopposed" ||
    outcome.kind === "primary-not-included"
    ? outcome.winner.party
    : undefined;
};

const delegationOf = (house: readonly LatestSeat[]): DelegationCount[] => {
  const counts = new Map<Party, number>();
  for (const { result } of house) {
    const party = winnerParty(result);
    if (party !== undefined) counts.set(party, (counts.get(party) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([party, seats]) => ({ party, seats }))
    .toSorted((a, b) => b.seats - a.seats || a.party.localeCompare(b.party));
};

const latestHouse = (house: Seats, state: string): { year?: number; seats: LatestSeat[] } => {
  const districts = Object.entries(house).filter(([seat]) => seat.startsWith(`${state}-`));
  const regularYears = districts.flatMap(([, results]) =>
    results.filter((result) => !result.special).map((result) => result.year),
  );
  if (regularYears.length === 0) return { seats: [] };
  const year = Math.max(...regularYears);
  const seats = districts
    .flatMap(([seat, results]) => {
      const result = latest(results.filter((each) => each.year === year && !each.special));
      return result === undefined ? [] : [{ office: "house" as const, seat, result }];
    })
    .toSorted((a, b) => a.seat.localeCompare(b.seat));
  return { year, seats };
};

export const stateSummary = (
  histories: Readonly<Record<HistoryOffice, Seats>>,
  state: string,
): StateSummary => {
  const governorResult = latest(histories.governor[state] ?? []);
  const house = latestHouse(histories.house, state);
  return {
    senate: latestSenate(histories.senate[state] ?? [], state),
    ...(governorResult === undefined
      ? {}
      : { governor: { office: "governor", seat: state, result: governorResult } }),
    house: house.seats,
    ...(house.year === undefined ? {} : { houseYear: house.year }),
    delegation: delegationOf(house.seats),
  };
};
