import { CHAMBER, OFFICE_TITLE, type MapOffice } from "@/app/map/[office]/map-view.ts";
import { tallyCalls } from "@/lib/races/map-status.ts";
import { marginPoints, shapeIdFor, toDetail, type RaceDetail } from "@/lib/races/race-detail.ts";
import type { OfficeResults, Party, Race, SeatCount } from "@/lib/races/types.ts";

// The election-night dashboard's numbers, worked out from the same civicAPI results the maps use.
// Nothing here is estimated: seat counts are the source's, and "needs N more" is the majority
// minus the seats the source reports.

export type OfficeData = { office: MapOffice; results: OfficeResults };

// Each race links to its office's map, at the race's card.
export const raceHref = (race: Race): string => `/map/${race.key.office}#race-${shapeIdFor(race)}`;

type PartyStanding = {
  party: Party;
  label: string;
  seats: number;
  // Seats still needed for a majority; 0 once reached. Undefined for governors.
  needed?: number;
};

export type ChamberSummary = {
  office: MapOffice;
  title: string;
  size: number;
  majority?: number;
  seats: readonly SeatCount[];
  standings: readonly PartyStanding[];
  racesCalled: number;
  racesTotal: number;
};

const CHAMBER_TITLE: Readonly<Record<MapOffice, string>> = {
  house: "House",
  senate: "Senate",
  governor: "Governors",
};

// The parties in a fixed order (Democratic, Republican, then others), never by who leads.
const PARTY_ORDER: Readonly<Record<Party, number>> = {
  democratic: 0,
  republican: 1,
  independent: 2,
  other: 3,
};

export const chamberSummary = ({ office, results }: OfficeData): ChamberSummary => {
  const chamber = CHAMBER[office];
  const { majority } = chamber;
  const tally = tallyCalls(results.races);
  const racesCalled = Object.values(tally.called).reduce((sum, count) => sum + count, 0);
  return {
    office,
    title: CHAMBER_TITLE[office],
    size: chamber.size,
    ...(majority === undefined ? {} : { majority }),
    seats: results.seats,
    standings: results.seats
      .toSorted((a, b) => PARTY_ORDER[a.party] - PARTY_ORDER[b.party])
      .map((row) => ({
        party: row.party,
        label: row.label,
        seats: row.seats,
        ...(majority === undefined ? {} : { needed: Math.max(majority - row.seats, 0) }),
      })),
    racesCalled,
    racesTotal: results.races.length,
  };
};

export type ClosestRace = {
  id: string;
  href: string;
  office: string;
  detail: RaceDetail;
  leadPoints: number;
  // Undefined when the source doesn't give vote counts for both of the top two.
  leadVotes?: number;
};

const leadVotes = (detail: RaceDetail): number | undefined => {
  const [first, second] = detail.candidates;
  if (first?.votes === undefined || second?.votes === undefined) return undefined;
  return first.votes - second.votes;
};

// Uncalled races with votes counted, the smallest lead between the top two first; ties by name
// so the order never depends on party.
export const closestRaces = (offices: readonly OfficeData[], limit: number): ClosestRace[] =>
  offices
    .flatMap(({ office, results }) =>
      results.races
        .filter((race) => race.status.kind === "not-called")
        .flatMap((race) => {
          const detail = toDetail(race);
          const points = marginPoints(detail);
          if (points === undefined) return [];
          const votes = leadVotes(detail);
          return [
            {
              id: race.id,
              href: raceHref(race),
              office: OFFICE_TITLE[office],
              detail,
              leadPoints: points,
              ...(votes === undefined ? {} : { leadVotes: votes }),
            },
          ];
        }),
    )
    .toSorted((a, b) => a.leadPoints - b.leadPoints || a.detail.title.localeCompare(b.detail.title))
    .slice(0, limit);

// Uncalled races with no votes counted yet, which the closest list can't rank.
export const uncountedRaces = (offices: readonly OfficeData[]): number =>
  offices
    .flatMap(({ results }) => results.races)
    .filter(
      (race) => race.status.kind === "not-called" && marginPoints(toDetail(race)) === undefined,
    ).length;
