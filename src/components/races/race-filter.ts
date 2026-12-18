import { compareNames } from "@/lib/races/candidate-order.ts";
import { marginPoints, type RaceDetail } from "@/lib/races/race-detail.ts";

export const RACE_FILTERS = ["all", "not-called", "called", "closest"] as const;
export type RaceFilter = (typeof RACE_FILTERS)[number];

const matches = (race: RaceDetail, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  if (needle === "") return true;
  return (
    race.title.toLowerCase().includes(needle) ||
    race.shapeId.toLowerCase() === needle ||
    race.candidates.some((candidate) => candidate.name.toLowerCase().includes(needle))
  );
};

// "closest": uncalled races with votes counted, smallest gap between the top two first, ties by
// title. Runoffs are left out: no one is still leading, a later round decides (as on /live).
export const filterRaces = (
  races: readonly RaceDetail[],
  filter: RaceFilter,
  query: string,
): RaceDetail[] => {
  const searched = races.filter((race) => matches(race, query));
  if (filter === "called") return searched.filter((race) => race.statusKind === "called");
  if (filter === "not-called") return searched.filter((race) => race.statusKind !== "called");
  if (filter === "closest") {
    return searched
      .filter((race) => race.statusKind === "not-called" && marginPoints(race) !== undefined)
      .toSorted(
        (a, b) => (marginPoints(a) ?? 0) - (marginPoints(b) ?? 0) || compareNames(a.title, b.title),
      );
  }
  return searched;
};
