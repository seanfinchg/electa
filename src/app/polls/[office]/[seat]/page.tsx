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
import { PollAnswers } from "@/components/polls/PollAnswers.tsx";
import { PollAttribution } from "@/components/polls/PollAttribution.tsx";
import { PollDetails } from "@/components/polls/PollDetails.tsx";
import { PollTrendChart } from "@/components/polls/PollTrendChart.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { groupByRace, type PollRace } from "@/lib/polls/group.ts";
import { trendSeries } from "@/lib/polls/trend.ts";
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
  return race === undefined ? {} : { title: `2026 ${racePageTitle(office, race)}` };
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
        <RacePolls office={office} race={race} asOf={result.asOf} />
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
}: {
  office: MapOffice;
  race: PollRace | undefined;
  asOf: string;
}) => {
  if (race === undefined) notFound();
  const series = trendSeries(race.polls);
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
        <PollAttribution asOf={asOf} />
      </header>

      {series !== undefined && (
        <section aria-labelledby="trend-heading" className="flex flex-col gap-3">
          <h2 id="trend-heading" className="text-xl font-semibold text-ink">
            Polls over time
          </h2>
          <div className="rounded-card border border-line bg-surface p-4">
            <PollTrendChart series={series} />
          </div>
        </section>
      )}

      <section aria-labelledby="polls-heading" className="flex flex-col gap-3">
        <h2 id="polls-heading" className="text-xl font-semibold text-ink">
          Every poll
        </h2>
        <ol className="flex flex-col gap-3">
          {race.polls.map((poll) => (
            <li
              key={poll.id}
              className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4"
            >
              <h3 className="font-semibold text-ink">{poll.pollster}</h3>
              <PollAnswers answers={poll.answers} />
              <PollDetails poll={poll} />
              {poll.sourceUrl === undefined ? (
                <p className="text-sm text-muted">No link to the original release.</p>
              ) : (
                <a
                  href={poll.sourceUrl}
                  rel="noopener noreferrer nofollow"
                  className="w-fit text-sm text-accent underline underline-offset-2"
                >
                  Original release from {poll.pollster}
                </a>
              )}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
};

export default RacePollsPage;
