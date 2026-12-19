import { OFFICE_TITLE, type MapOffice } from "@/app/map/[office]/map-view.ts";
import { raceHref } from "@/app/polls/polls-view.ts";
import { pollAverage } from "@/lib/polls/average.ts";
import type { PollRace } from "@/lib/polls/group.ts";
import { trendSeries } from "@/lib/polls/trend.ts";

// The /polls hub: one row per race with polls, across offices. Rows are plain data so the
// client-side sort can take them as props.

export type HubRow = {
  key: string;
  office: MapOffice;
  officeTitle: string;
  title: string;
  href: string;
  pollCount: number;
  // The latest poll, by its last day of fieldwork (YYYY-MM-DD).
  latestEnd: string;
  latestPollster: string;
  // Electa's average on the latest poll's day, when the race has one (D-40).
  average?: { date: string; shares: readonly { name: string; value: number }[] };
};

export const HUB_SORTS = ["recent", "count"] as const;
export type HubSort = (typeof HUB_SORTS)[number];

const averageFor = (race: PollRace): HubRow["average"] => {
  const series = trendSeries(race.polls);
  if (series === undefined) return undefined;
  const latest = pollAverage(race.polls, series.candidates)?.latest;
  if (latest === undefined) return undefined;
  return {
    date: latest.date,
    shares: series.candidates.map((name, index) => ({ name, value: latest.values[index] ?? 0 })),
  };
};

export const hubRows = (office: MapOffice, races: readonly PollRace[]): HubRow[] =>
  races.flatMap((race) => {
    const [latest] = race.polls;
    if (latest === undefined) return [];
    const average = averageFor(race);
    return [
      {
        key: race.raceId,
        office,
        officeTitle: OFFICE_TITLE[office],
        title: race.title,
        href: raceHref(office, race),
        pollCount: race.polls.length,
        latestEnd: latest.endDate,
        latestPollster: latest.pollster,
        ...(average === undefined ? {} : { average }),
      },
    ];
  });

// Ties fall back to the other measure, then the race's name, then its key, so the order never
// depends on a source's input order or favours a party.
const byTitle = (a: HubRow, b: HubRow) =>
  a.title.localeCompare(b.title, "en-US") || a.key.localeCompare(b.key);

const COMPARE: Readonly<Record<HubSort, (a: HubRow, b: HubRow) => number>> = {
  recent: (a, b) =>
    b.latestEnd.localeCompare(a.latestEnd) || b.pollCount - a.pollCount || byTitle(a, b),
  count: (a, b) =>
    b.pollCount - a.pollCount || b.latestEnd.localeCompare(a.latestEnd) || byTitle(a, b),
};

export const sortHubRows = (rows: readonly HubRow[], sort: HubSort): HubRow[] =>
  rows.toSorted(COMPARE[sort]);

export const isHubSort = (value: unknown): value is HubSort =>
  HUB_SORTS.some((sort) => sort === value);

// The oldest fetch time among the offices that loaded, so "as of" never overstates how fresh the
// list is. Undefined when none loaded.
export const oldestAsOf = (
  results: readonly { ok: boolean; asOf?: string }[],
): string | undefined =>
  results
    .flatMap((result) => (result.ok && result.asOf !== undefined ? [result.asOf] : []))
    .toSorted()
    .at(0);
