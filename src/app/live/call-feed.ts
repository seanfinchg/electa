import { OFFICE_TITLE, type MapOffice } from "@/app/map/[office]/map-view.ts";
import type { OfficeData } from "@/app/live/dashboard.ts";
import { raceHref } from "@/lib/races/race-detail.ts";
import type { Party } from "@/lib/races/types.ts";

// The feed of race calls. civicAPI flags each winner but publishes no call time, so the feed
// can't say when a call was made. What it can say honestly: a call that appears while the page
// is open first showed up in the data updated at a given time; calls already there when the page
// opened were made by then.

export type CallItem = {
  id: string;
  href: string;
  office: string;
  title: string;
  winner: string;
  party: Party;
  partyLabel: string;
  caller: string;
  // The source's update time for the data this call came in.
  asOf: string;
};

const OFFICE_ORDER: Readonly<Record<MapOffice, number>> = { senate: 0, governor: 1, house: 2 };

// Every called race, Senate then governors then House, each by race name.
export const callItems = (offices: ReadonlyArray<OfficeData & { asOf: string }>): CallItem[] =>
  offices
    .toSorted((a, b) => OFFICE_ORDER[a.office] - OFFICE_ORDER[b.office])
    .flatMap(({ office, results, asOf }) =>
      results.races
        .flatMap((race) => {
          const { status } = race;
          if (status.kind !== "called") return [];
          const { winner, caller } = status.call;
          return [
            {
              id: race.id,
              href: raceHref(race.id),
              office: OFFICE_TITLE[office],
              title: race.key.special ? `${race.name} (special)` : race.name,
              winner: winner.name,
              party: winner.party,
              partyLabel: winner.partyLabel,
              caller,
              asOf,
            },
          ];
        })
        .toSorted((a, b) => a.title.localeCompare(b.title)),
    );

// When the page first saw each call. `new` calls appeared after the page opened.
type Sighting = { asOf: string; isNew: boolean };
export type Sightings = Readonly<Record<string, Sighting>>;

// A call is keyed by race and winner, so a changed call counts as a new one.
const callKey = (call: CallItem) => `${call.id}:${call.winner}`;

export const recordSightings = (
  previous: Sightings | undefined,
  calls: readonly CallItem[],
): Sightings =>
  Object.fromEntries(
    calls.map((call) => {
      const key = callKey(call);
      const seen = previous?.[key];
      return [key, seen ?? { asOf: call.asOf, isNew: previous !== undefined }];
    }),
  );

export type FeedEntry = CallItem & { sighting: Sighting };

// New calls first, most recently seen first; then the calls that were already in, in their
// stated order.
export const feedEntries = (calls: readonly CallItem[], sightings: Sightings): FeedEntry[] => {
  const entries = calls.map((call) => ({
    ...call,
    sighting: sightings[callKey(call)] ?? { asOf: call.asOf, isNew: false },
  }));
  const fresh = entries
    .filter((entry) => entry.sighting.isNew)
    .toSorted((a, b) => Date.parse(b.sighting.asOf) - Date.parse(a.sighting.asOf));
  return [...fresh, ...entries.filter((entry) => !entry.sighting.isNew)];
};

// Changes whenever the set of calls does, so the feed knows to record new sightings.
export const callsSignature = (calls: readonly CallItem[]): string => calls.map(callKey).join("|");
