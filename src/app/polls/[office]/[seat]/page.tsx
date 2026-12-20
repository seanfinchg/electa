import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  isMapOffice,
  MAP_OFFICES,
  OFFICE_TITLE,
  type MapOffice,
} from "@/app/map/[office]/map-view.ts";
import { pollCount, pollsHref, racePageTitle } from "@/app/polls/polls-view.ts";
import { PollAttribution } from "@/components/polls/PollAttribution.tsx";
import { PollAverageSummary } from "@/components/polls/PollAverageSummary.tsx";
import { RacePollsExplorer } from "@/components/polls/RacePollsExplorer.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { pollAverage } from "@/lib/polls/average.ts";
import { groupByRace, type PollRace } from "@/lib/polls/group.ts";
import { trendSeries } from "@/lib/polls/trend.ts";
import type { SourceMeta } from "@/lib/sources/fetch-source.ts";
import { votehubPolls } from "@/lib/sources/votehub/polls.ts";

type Params = { office: string; seat: string };

const ELECTION = ELECTIONS["2026-general"];

// Every race VoteHub has polls for, from the same hourly cache the pages read. Races first polled
// after the build render on their first visit.
export const generateStaticParams = async (): Promise<Params[]> => {
  const perOffice = await Promise.all(
    MAP_OFFICES.map(async (office) => {
      const result = await votehubPolls(ELECTION.id, office);
      return result.ok ? groupByRace(result.data).map((race) => ({ office, seat: race.slug })) : [];
    }),
  );
  const params = perOffice.flat();
  // Cache Components needs at least one entry to check the route; this one renders "not found".
  return params.length > 0 ? params : [{ office: "senate", seat: "none" }];
};

const findRace = async (office: MapOffice, seat: string) => {
  const result = await votehubPolls(ELECTION.id, office);
  if (!result.ok) return { result, race: undefined };
  return { result, race: groupByRace(result.data).find((race) => race.slug === seat) };
};

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { office, seat } = await params;
  if (!isMapOffice(office)) return {};
  const { race } = await findRace(office, seat);
  return race === undefined
    ? {}
    : {
        title: `2026 ${racePageTitle(office, race)}`,
        alternates: { canonical: `/polls/${office}/${seat}` },
      };
};

const RacePollsPage = async ({ params }: { params: Promise<Params> }) => {
  const { office, seat } = await params;
  if (!isMapOffice(office)) notFound();
  const { result, race } = await findRace(office, seat);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={pollsHref(office)}
        className="flex min-h-11 w-fit items-center text-accent underline underline-offset-2"
      >
        All {OFFICE_TITLE[office]} polls
      </Link>
      {result.ok ? (
        <RacePolls office={office} race={race} asOf={result.asOf} source={result.source} />
      ) : (
        <SourceUnavailable source={result.source} reason={result.reason} />
      )}
    </div>
  );
};

const RacePolls = ({
  office,
  race,
  asOf,
  source,
}: {
  office: MapOffice;
  race: PollRace | undefined;
  asOf: string;
  source: SourceMeta;
}) => {
  if (race === undefined) notFound();
  const series = trendSeries(race.polls);
  const average = series === undefined ? undefined : pollAverage(race.polls, series.candidates);
  const anyMarginOfError = race.polls.some((poll) => poll.marginOfError !== undefined);
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          2026 {racePageTitle(office, race)}
        </h1>
        <p className="max-w-3xl text-muted">
          {pollCount(race.polls.length)} of the general election, newest first by the last day of
          fieldwork. Within each poll, names are in order of share.
          {anyMarginOfError
            ? ""
            : " The source doesn't publish margins of error; each poll's release may give one."}
        </p>
        <PollAttribution asOf={asOf} source={source} />
      </header>

      <PollAverageSummary average={average} candidates={series?.candidates ?? []} />
      <RacePollsExplorer polls={race.polls} series={series} average={average} />
    </>
  );
};

export default RacePollsPage;
