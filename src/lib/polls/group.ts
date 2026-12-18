import { districtName } from "@/lib/geo/district-shapes.ts";
import { stateByPostal } from "@/lib/geo/states.ts";
import type { Poll } from "@/lib/polls/types.ts";
import type { RaceKey } from "@/lib/races/types.ts";

// The polls for one race, newest first.
export type PollRace = {
  raceId: string;
  // The race's part of the URL: "MI", "OH-special", "PA-07", "AK-AL".
  slug: string;
  title: string;
  race: RaceKey;
  polls: readonly Poll[];
};

export const raceSlug = (race: RaceKey): string => {
  const seat =
    race.office === "house"
      ? `-${race.district === undefined || race.district === 0 ? "AL" : String(race.district).padStart(2, "0")}`
      : "";
  return `${race.state}${seat}${race.special ? "-special" : ""}`;
};

// "Michigan", "Ohio (special)", "Pennsylvania's 7th District", "Alaska at-large".
export const raceTitle = (race: RaceKey): string => {
  const place =
    race.office === "house"
      ? districtName(raceSlug({ ...race, special: false }))
      : (stateByPostal(race.state)?.name ?? race.state);
  return race.special ? `${place} (special)` : place;
};

// Newest first by the last day of fieldwork, then by its first day, then pollster and id, so
// ties keep a stable order that favours no one.
export const byNewest = (a: Poll, b: Poll): number =>
  b.endDate.localeCompare(a.endDate) ||
  b.startDate.localeCompare(a.startDate) ||
  a.pollster.localeCompare(b.pollster) ||
  a.id.localeCompare(b.id);

// Races with the most recent poll first; races whose latest polls ended the same day are in
// alphabetical order.
const byLatestPoll = (a: PollRace, b: PollRace): number =>
  (b.polls[0]?.endDate ?? "").localeCompare(a.polls[0]?.endDate ?? "") ||
  a.title.localeCompare(b.title);

export const groupByRace = (polls: readonly Poll[]): PollRace[] => {
  const byRace = new Map<string, Poll[]>();
  for (const poll of polls) byRace.set(poll.raceId, [...(byRace.get(poll.raceId) ?? []), poll]);
  return [...byRace.values()]
    .flatMap((group) => {
      const [first] = group;
      if (first === undefined) return [];
      return [
        {
          raceId: first.raceId,
          slug: raceSlug(first.race),
          title: raceTitle(first.race),
          race: first.race,
          polls: group.toSorted(byNewest),
        },
      ];
    })
    .toSorted(byLatestPoll);
};
