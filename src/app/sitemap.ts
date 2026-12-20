import type { MetadataRoute } from "next";

import { MAP_YEAR } from "@/app/elections/[year]/electoral-college/electoral-map.ts";
import { PRIMARY_YEARS } from "@/app/elections/[year]/primaries/primaries-view.ts";
import { ELECTION_YEARS } from "@/app/elections/[year]/year-view.ts";
import { MAP_OFFICES } from "@/app/map/[office]/map-view.ts";
import { pollsHref, raceHref as pollRaceHref } from "@/app/polls/polls-view.ts";
import { stateHref, yearHref } from "@/app/president/president-view.ts";
import { isShiftOffice } from "@/app/shifts/[office]/[year]/shift-view.ts";
import { sitemapEntries, STATIC_PATHS } from "@/app/sitemap-entries.ts";
import { ELECTIONS } from "@/lib/elections.ts";
import { STATES } from "@/lib/geo/states.ts";
import { officeHistory, presidentHistory } from "@/lib/history/load.ts";
import { HISTORY_OFFICES } from "@/lib/history/schema.ts";
import { seatSlug } from "@/lib/history/seat.ts";
import { shiftYears } from "@/lib/history/shift.ts";
import { pastPolls } from "@/lib/past-polls/load.ts";
import { cycles, pastPollsHref, pastRaceHref } from "@/lib/past-polls/view.ts";
import { groupByRace } from "@/lib/polls/group.ts";
import { raceHref } from "@/lib/races/race-detail.ts";
import { civicRaces } from "@/lib/sources/civicapi/races.ts";
import { votehubPolls } from "@/lib/sources/votehub/polls.ts";

// The same lists the pages' generateStaticParams build from, read through the same caches. A
// source that is down drops its pages rather than listing the stand-in ids those use.
const ELECTION = ELECTIONS["2026-general"];
// Statewide races only, as /races/[id] prerenders; House seats aren't listed.
const LISTED_RACE_OFFICES = ["senate", "governor"] as const;

const fixedPaths = (): string[] => [
  ...STATIC_PATHS,
  ...ELECTION_YEARS.map((year) => `/elections/${year}`),
  ...PRIMARY_YEARS.map((year) => `/elections/${year}/primaries`),
  `/elections/${MAP_YEAR}/electoral-college`,
  ...MAP_OFFICES.flatMap((office) => [`/map/${office}`, pollsHref(office)]),
  ...STATES.flatMap((state) => {
    const slug = state.postal.toLowerCase();
    return [`/states/${slug}`, `/vote/${slug}`, stateHref(state.postal)];
  }),
];

const historyPaths = async (): Promise<string[]> => {
  const offices = await Promise.all(
    HISTORY_OFFICES.map(async (office) => ({ office, history: await officeHistory(office) })),
  );
  return offices.flatMap(({ office, history }) => {
    if (!history.ok) return [];
    const seats = Object.keys(history.seats).map(
      (seat) => `/races/history/${seatSlug(office, seat)}`,
    );
    const shifts = isShiftOffice(office)
      ? shiftYears(history.seats, office).map((year) => `/shifts/${office}/${year}`)
      : [];
    return [...seats, ...shifts];
  });
};

const presidentPaths = async (): Promise<string[]> => {
  const history = await presidentHistory();
  return history.ok ? history.years.map((year) => yearHref(year.year)) : [];
};

const pastPollPaths = async (): Promise<string[]> => {
  const polls = await pastPolls();
  if (!polls.ok) return [];
  return [
    ...cycles(polls.races).map(({ cycle }) => pastPollsHref(cycle)),
    ...polls.races.map((race) => pastRaceHref(race)),
  ];
};

const racePaths = async (): Promise<string[]> => {
  const results = await Promise.all(
    LISTED_RACE_OFFICES.map((office) => civicRaces(ELECTION.id, office)),
  );
  return results.flatMap((result) =>
    result.ok ? result.data.races.map((race) => raceHref(race.id)) : [],
  );
};

const pollRacePaths = async (): Promise<string[]> => {
  const perOffice = await Promise.all(
    MAP_OFFICES.map(async (office) => {
      const result = await votehubPolls(ELECTION.id, office);
      return result.ok ? groupByRace(result.data).map((race) => pollRaceHref(office, race)) : [];
    }),
  );
  return perOffice.flat();
};

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  const dynamic = await Promise.all([
    presidentPaths(),
    racePaths(),
    historyPaths(),
    pollRacePaths(),
    pastPollPaths(),
  ]);
  return sitemapEntries([...fixedPaths(), ...dynamic.flat()]);
};

export default sitemap;
