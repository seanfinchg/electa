import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { PresidentUnavailable } from "@/app/president/PresidentUnavailable.tsx";
import {
  ELECTORS_NOTE,
  formatMargin,
  formatShare,
  formatVotes,
  METHOD_NOTE,
  stateHref,
  stateName,
  yearHref,
} from "@/app/president/president-view.ts";
import { DatasetCredit } from "@/components/ui/DatasetCredit.tsx";
import { STATES, stateByPostal } from "@/lib/geo/states.ts";
import { presidentHistory } from "@/lib/history/load.ts";
import { stateResults } from "@/lib/history/president.ts";
import { pastPollRacesAt } from "@/lib/past-polls/load.ts";
import { pastRaceHref, racesForElection } from "@/lib/past-polls/view.ts";
import { MEDSL_PRESIDENT } from "@/lib/sources/medsl/source.ts";

type Params = { state: string };

export const generateStaticParams = (): Params[] =>
  STATES.map((state) => ({ state: state.postal.toLowerCase() }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const info = stateByPostal((await params).state.toUpperCase());
  return info === undefined
    ? {}
    : {
        title: `Presidential results in ${info.name}`,
        alternates: { canonical: stateHref(info.postal) },
      };
};

const PollsLink = ({ href, children }: { href: string | undefined; children: ReactNode }) =>
  href === undefined ? undefined : (
    <Link href={href} className="w-fit text-sm text-accent underline underline-offset-2">
      {children}
    </Link>
  );

const PresidentStatePage = async ({ params }: { params: Promise<Params> }) => {
  const { state: slug } = await params;
  const info = stateByPostal(slug.toUpperCase());
  if (info === undefined || info.postal.toLowerCase() !== slug) notFound();
  const state = info.postal;
  const history = await presidentHistory();
  if (!history.ok) return <PresidentUnavailable reason={history.reason} />;
  const rows = stateResults(history.years, state);
  const stateRaces = await pastPollRacesAt(`/president/state/${slug}`);
  const pollsHref = (year: number): string | undefined => {
    const [race] = racesForElection(stateRaces, { year, special: false, runoff: false });
    return race === undefined ? undefined : pastRaceHref(race);
  };
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link href={`/states/${slug}`} className="text-sm text-accent underline underline-offset-2">
          {info.name}: all seats and voting information
        </Link>
        <p className="kicker text-muted">Past results · President</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Presidential results in {stateName(state)}
        </h1>
        <DatasetCredit sources={[MEDSL_PRESIDENT]} />
      </header>
      {rows.length === 0 ? (
        <p className="text-muted">The dataset has no presidential results for this state.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {rows.map(({ year, result }) => (
            <li
              key={year}
              className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4"
            >
              <h2 className="font-semibold text-ink">
                <Link href={yearHref(year)} className="underline underline-offset-2">
                  {year}
                </Link>
              </h2>
              <ul className="flex flex-col gap-1 text-sm">
                {result.candidates.map((candidate) => (
                  <li
                    key={candidate.name}
                    className="flex flex-wrap justify-between gap-x-4 text-ink"
                  >
                    <span>
                      {candidate.name} <span className="text-muted">({candidate.partyLabel})</span>
                    </span>
                    <span className="tabular-nums">
                      {formatVotes(candidate.votes)} · {formatShare(candidate.share)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-muted">
                Margin {formatMargin(result.marginPoints)} · {formatVotes(result.totalVotes)} votes
                cast
                {result.otherVotes > 0 ? ` · ${formatVotes(result.otherVotes)} for others` : ""}
              </p>
              <PollsLink href={pollsHref(year)}>
                Polls in {stateName(state)} before the {year} election
              </PollsLink>
            </li>
          ))}
        </ol>
      )}
      <section aria-labelledby="notes-heading" className="flex flex-col gap-2 text-sm text-muted">
        <h2 id="notes-heading" className="text-xl font-semibold text-ink">
          About these figures
        </h2>
        <p>{METHOD_NOTE}</p>
        <p>{ELECTORS_NOTE}</p>
      </section>
    </div>
  );
};

export default PresidentStatePage;
