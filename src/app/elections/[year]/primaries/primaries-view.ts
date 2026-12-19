import { contestTitle, formatDay } from "@/app/elections/[year]/year-view.ts";
import { stateByPostal } from "@/lib/geo/states.ts";
import type { UpcomingYear } from "@/lib/schedule/calendar.ts";
import {
  NEW_HAMPSHIRE_NOTE,
  PRESIDENTIAL_CALENDARS_2028,
  statePrimaries,
  type NominatingParty,
  type StatePrimary,
} from "@/lib/schedule/primaries.ts";
import {
  SCHEDULE_SOURCES,
  type ScheduleSource,
  type ScheduleSourceId,
} from "@/lib/schedule/sources.ts";

// Text for /elections/<year>/primaries.

export const PRIMARY_YEARS: readonly UpcomingYear[] = [2027, 2028];

export const parsePrimaryYear = (value: string): UpcomingYear | undefined =>
  PRIMARY_YEARS.find((year) => String(year) === value);

export const PARTY_TITLE: Readonly<Record<NominatingParty, string>> = {
  democratic: "Democratic Party",
  republican: "Republican Party",
};

export const stateName = (postal: string): string => stateByPostal(postal)?.name ?? postal;

const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// "2027-08" → "August 2027".
export const formatMonth = (month: string): string =>
  monthName.format(new Date(`${month}-01T00:00:00Z`));

export const contestDateText = (date: string | undefined): string =>
  date === undefined ? "Date not set" : formatDay(date);

// "Mississippi governor: primary runoff, if needed"; contests resting on a news report say
// they're expected.
export const primaryText = (entry: StatePrimary): string =>
  `${contestTitle(entry.contest)}: ${entry.kind === "primary" ? "primary" : "primary runoff, if needed"}${entry.contest.status === "expected" ? " (expected, not yet published by the state)" : ""}`;

export const hasPresidentialContests = (year: UpcomingYear): boolean => year === 2028;

// Every source the page cites, each once, in the order first used.
export const primarySources = (year: UpcomingYear): ScheduleSource[] => {
  const ids = new Set<ScheduleSourceId>();
  if (hasPresidentialContests(year)) {
    for (const calendar of PRESIDENTIAL_CALENDARS_2028) ids.add(calendar.source);
    ids.add(NEW_HAMPSHIRE_NOTE.source);
  }
  for (const entry of statePrimaries(year)) ids.add(entry.source);
  return [...ids].map((id) => SCHEDULE_SOURCES[id]);
};
