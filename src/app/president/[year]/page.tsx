import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PresidentUnavailable } from "@/app/president/PresidentUnavailable.tsx";
import {
  archivesHref,
  byStateName,
  ELECTORS_NOTE,
  formatMargin,
  formatShare,
  formatVotes,
  legend,
  METHOD_NOTE,
  parseYearParam,
  shapeStyles,
  stateHref,
  stateName,
  yearHref,
} from "@/app/president/president-view.ts";
import { LinkedStateMap } from "@/components/map/LinkedStateMap.tsx";
import { DatasetCredit } from "@/components/ui/DatasetCredit.tsx";
import { stateShapes } from "@/lib/geo/state-shapes.ts";
import { presidentHistory } from "@/lib/history/load.ts";
import {
  nationalTotals,
  type PresidentYear,
  type StatePresidentResult,
} from "@/lib/history/president.ts";
import { pastPolls } from "@/lib/past-polls/load.ts";
import { pastRaceHref, racesForElection, racesWithResultAt } from "@/lib/past-polls/view.ts";
import { MEDSL_PRESIDENT } from "@/lib/sources/medsl/source.ts";

type Params = { year: string };

// Every year in the dataset is built ahead of time; the file only changes with a rebuild.
export const generateStaticParams = async (): Promise<Params[]> => {
  const history = await presidentHistory();
  const years = history.ok ? history.years.map((year) => String(year.year)) : [];
  return (years.length > 0 ? years : ["2024"]).map((year) => ({ year }));
};

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { year } = await params;
  return /^\d{4}$/.test(year) ? { title: `${year} presidential results by state` } : {};
};

const STATE_SHAPES = stateShapes();

const PresidentYearPage = async ({ params }: { params: Promise<Params> }) => {
  const history = await presidentHistory();
  if (!history.ok) return <PresidentUnavailable reason={history.reason} />;
  const year = parseYearParam(
    (await params).year,
    history.years.map((each) => each.year),
  );
  const data = history.years.find((each) => each.year === year);
  if (data === undefined) notFound();
  const title = `${data.year} presidential election: results by state`;
  const polls = await pastPolls();
  const nationalPolls = polls.ok
    ? racesForElection(racesWithResultAt(polls.races, yearHref(data.year)), {
        year: data.year,
        special: false,
        runoff: false,
      })[0]
    : undefined;
  return (
    <div className="flex flex-col gap-6">
      <header className="flex max-w-3xl flex-col gap-3">
        <p className="kicker text-muted">Past results · President</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="text-muted">
          The popular vote in each state, compiled from official state results by the MIT Election
          Data and Science Lab.
        </p>
        <DatasetCredit sources={[MEDSL_PRESIDENT]} />
        {nationalPolls !== undefined && (
          <Link
            href={pastRaceHref(nationalPolls)}
            className="w-fit text-sm text-accent underline underline-offset-2"
          >
            National polls before the {data.year} election
          </Link>
        )}
      </header>
      <nav aria-label="Election year">
        <ul className="flex flex-wrap gap-2">
          {history.years.map((each) => (
            <li key={each.year}>
              <Link
                href={yearHref(each.year)}
                aria-current={each.year === data.year ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-control border px-3 tabular-nums ${each.year === data.year ? "border-ink bg-accent-soft font-semibold text-ink" : "border-line bg-surface text-muted hover:text-ink"}`}
              >
                {each.year}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <National year={data} />
      <LinkedStateMap
        title={`${title}: candidate with the most votes in each state`}
        shapes={STATE_SHAPES}
        styles={shapeStyles(data)}
        fallback={{ tone: "no-race", label: "no result in the dataset" }}
        legend={legend(data)}
      />
      <StateTable year={data} />
      <section
        aria-labelledby="notes-heading"
        className="flex max-w-3xl flex-col gap-2 text-sm text-muted"
      >
        <h2 id="notes-heading" className="text-xl font-semibold text-ink">
          About these figures
        </h2>
        <p>{METHOD_NOTE}</p>
        <p>
          {ELECTORS_NOTE}{" "}
          <a
            href={archivesHref(data.year)}
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-2"
          >
            {data.year} Electoral College results (National Archives)
          </a>
          .
        </p>
      </section>
    </div>
  );
};

const National = ({ year }: { year: PresidentYear }) => {
  const totals = nationalTotals(year);
  return (
    <section
      aria-labelledby="national-heading"
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
    >
      <h2 id="national-heading" className="text-xl font-semibold text-ink">
        National popular vote
      </h2>
      <ul className="flex flex-col gap-1">
        {totals.candidates.map((candidate) => (
          <li key={candidate.name} className="flex flex-wrap justify-between gap-x-4 text-ink">
            <span>
              {candidate.name} <span className="text-muted">({candidate.partyLabel})</span>
            </span>
            <span className="tabular-nums">
              {formatVotes(candidate.votes)} · {formatShare(candidate.share)}
            </span>
          </li>
        ))}
        {totals.otherVotes > 0 && (
          <li className="flex flex-wrap justify-between gap-x-4 text-muted">
            <span>All other candidates</span>
            <span className="tabular-nums">{formatVotes(totals.otherVotes)}</span>
          </li>
        )}
      </ul>
      <p className="text-sm text-muted">
        {formatVotes(totals.totalVotes)} votes in total: the sum of the state counts below. In order
        of votes.
      </p>
    </section>
  );
};

const StateTable = ({ year }: { year: PresidentYear }) => (
  <section aria-labelledby="states-heading" className="flex flex-col gap-3">
    <h2 id="states-heading" className="text-xl font-semibold text-ink">
      Every state in {year.year}
    </h2>
    <p className="text-sm text-muted">
      In order of state. The two candidates with the most votes in each state, most first.
    </p>
    <div className="overflow-x-auto rounded-card border border-line bg-surface">
      <table className="w-full min-w-xl text-start text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="p-3 text-start font-medium">
              State
            </th>
            <th scope="col" className="p-3 text-start font-medium">
              Most votes
            </th>
            <th scope="col" className="p-3 text-start font-medium">
              Second
            </th>
            <th scope="col" className="p-3 text-end font-medium">
              Margin
            </th>
            <th scope="col" className="p-3 text-end font-medium">
              Votes cast
            </th>
          </tr>
        </thead>
        <tbody>
          {byStateName(year.states).map((result) => (
            <StateRow key={result.state} result={result} />
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const StateRow = ({ result }: { result: StatePresidentResult }) => {
  const [leader, runnerUp] = result.candidates;
  return (
    <tr className="border-b border-line last:border-0">
      <th scope="row" className="p-3 text-start font-normal">
        <Link href={stateHref(result.state)} className="text-accent underline underline-offset-2">
          {stateName(result.state)}
        </Link>
      </th>
      <td className="p-3 text-ink">
        {leader === undefined
          ? "–"
          : `${leader.name} (${leader.partyLabel}) ${formatShare(leader.share)}`}
      </td>
      <td className="p-3 text-ink">
        {runnerUp === undefined
          ? "–"
          : `${runnerUp.name} (${runnerUp.partyLabel}) ${formatShare(runnerUp.share)}`}
      </td>
      <td className="p-3 text-end tabular-nums text-ink">{formatMargin(result.marginPoints)}</td>
      <td className="p-3 text-end tabular-nums text-ink">{formatVotes(result.totalVotes)}</td>
    </tr>
  );
};

export default PresidentYearPage;
