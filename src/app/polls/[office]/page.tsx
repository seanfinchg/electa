import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  isMapOffice,
  MAP_OFFICES,
  OFFICE_TITLE,
  type MapOffice,
} from "@/app/map/[office]/map-view.ts";
import { officePollsTitle, pollCount, pollsHref, raceHref } from "@/app/polls/polls-view.ts";
import { PollAnswers } from "@/components/polls/PollAnswers.tsx";
import { PollAttribution } from "@/components/polls/PollAttribution.tsx";
import { LinkCard } from "@/components/ui/LinkCard.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { TabLinks } from "@/components/ui/TabLinks.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { formatFieldDates, formatSample } from "@/lib/polls/format.ts";
import { groupByRace } from "@/lib/polls/group.ts";
import type { Poll } from "@/lib/polls/types.ts";
import { votehubPolls } from "@/lib/sources/votehub/polls.ts";

type Params = { office: string };

export const generateStaticParams = () => MAP_OFFICES.map((office) => ({ office }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { office } = await params;
  return isMapOffice(office)
    ? { title: officePollsTitle(office), alternates: { canonical: `/polls/${office}` } }
    : {};
};

const TABS = MAP_OFFICES.map((office) => ({
  href: pollsHref(office),
  label: OFFICE_TITLE[office],
}));

const OfficePollsPage = async ({ params }: { params: Promise<Params> }) => {
  const { office } = await params;
  if (!isMapOffice(office)) notFound();
  return <OfficePolls office={office} />;
};

const OfficePolls = async ({ office }: { office: MapOffice }) => {
  const election = ELECTIONS["2026-general"];
  const result = await votehubPolls(election.id, office);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <TabLinks label="Office" links={TABS} current={pollsHref(office)} />
        <h1 className="text-3xl font-bold tracking-tight text-ink">{officePollsTitle(office)}</h1>
        <p className="max-w-3xl text-muted">
          The latest published poll for each race, with who ran it, when, and whom they asked. Races
          polled most recently come first. Open a race for every poll and how they changed over
          time.
        </p>
      </header>

      {result.ok ? (
        <>
          <PollAttribution asOf={result.asOf} source={result.source} />
          <RaceCards office={office} polls={result.data} />
        </>
      ) : (
        <SourceUnavailable source={result.source} reason={result.reason} />
      )}
    </div>
  );
};

const RaceCards = ({ office, polls }: { office: MapOffice; polls: readonly Poll[] }) => {
  const races = groupByRace(polls);
  if (races.length === 0)
    return (
      <p className="rounded-card border border-line bg-surface p-5 text-muted">
        No general-election polls for {OFFICE_TITLE[office]} races have been published yet.
      </p>
    );
  return (
    <ul
      aria-label={`${OFFICE_TITLE[office]} races with polls`}
      className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      {races.map((race) => {
        const [latest] = race.polls;
        if (latest === undefined) return null;
        return (
          <li key={race.raceId}>
            <LinkCard href={raceHref(office, race)}>
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-lg font-semibold text-ink">{race.title}</h2>
                  <span className="shrink-0 text-sm text-muted">
                    {pollCount(race.polls.length)}
                  </span>
                </div>
                <PollAnswers answers={latest.answers} />
                <p className="text-sm text-muted">
                  Latest: {latest.pollster} · {formatFieldDates(latest)} · {formatSample(latest)}
                </p>
              </div>
            </LinkCard>
          </li>
        );
      })}
    </ul>
  );
};

export default OfficePollsPage;
