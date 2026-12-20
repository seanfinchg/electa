import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PastPollsCredit, PastPollsUnavailable } from "@/components/polls/PastPollsCredit.tsx";
import { pastPolls } from "@/lib/past-polls/load.ts";
import {
  cycles,
  locationTitle,
  OFFICE_LABEL,
  pastPollsHref,
  pastRaceHref,
  racesByOffice,
  raceTitle,
} from "@/lib/past-polls/view.ts";

type Params = { cycle: string };

export const generateStaticParams = async (): Promise<Params[]> => {
  const polls = await pastPolls();
  const list = polls.ok ? cycles(polls.races).map(({ cycle }) => String(cycle)) : [];
  return (list.length > 0 ? list : ["2022"]).map((cycle) => ({ cycle }));
};

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { cycle } = await params;
  return { title: `${cycle} past polls`, alternates: { canonical: `/polls/past/${cycle}` } };
};

const CyclePage = async ({ params }: { params: Promise<Params> }) => {
  const { cycle } = await params;
  const year = Number(cycle);
  if (!/^\d{4}$/.test(cycle)) notFound();
  const polls = await pastPolls();
  const offices = polls.ok ? racesByOffice(polls.races, year) : [];
  if (polls.ok && offices.length === 0) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={pastPollsHref()}
        className="flex min-h-11 w-fit items-center text-accent underline underline-offset-2"
      >
        All past polls
      </Link>
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-ink">{cycle} polls</h1>
        <p className="max-w-3xl text-muted">
          Races of the {cycle} cycle with polls in the weeks before Election Day, by office, then
          alphabetically by state. Open a race for every poll and its result.
        </p>
        <PastPollsCredit />
      </header>
      {polls.ok ? (
        offices.map(({ office, races }) => (
          <section
            key={office}
            aria-labelledby={`office-${office}`}
            className="flex flex-col gap-2"
          >
            <h2 id={`office-${office}`} className="text-xl font-semibold text-ink">
              {OFFICE_LABEL[office]}
            </h2>
            <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
              {races.map((race) => (
                <li key={race.slug}>
                  <Link
                    href={pastRaceHref(race)}
                    aria-label={raceTitle(race)}
                    className="flex min-h-11 items-center gap-2 text-accent underline underline-offset-2"
                  >
                    {locationTitle(race.location)}
                    {race.kind === "general" ? "" : ` (${race.kind.replace("-", " ")})`}
                    <span className="text-sm text-muted no-underline">{race.polls.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <PastPollsUnavailable reason={polls.reason} />
      )}
    </div>
  );
};

export default CyclePage;
