import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  contestDateText,
  formatMonth,
  hasPresidentialContests,
  PARTY_TITLE,
  parsePrimaryYear,
  primarySources,
  primaryText,
  PRIMARY_YEARS,
  stateName,
} from "@/app/elections/[year]/primaries/primaries-view.ts";
import { formatDay } from "@/app/elections/[year]/year-view.ts";
import type { UpcomingYear } from "@/lib/schedule/calendar.ts";
import {
  byMonth,
  NEW_HAMPSHIRE_NOTE,
  PRESIDENTIAL_CALENDARS_2028,
  statePrimaries,
  type PartyCalendar,
} from "@/lib/schedule/primaries.ts";
import { SCHEDULE_SOURCES, type ScheduleSourceId } from "@/lib/schedule/sources.ts";

type Params = { year: string };

export const generateStaticParams = (): Params[] =>
  PRIMARY_YEARS.map((year) => ({ year: String(year) }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const year = parsePrimaryYear((await params).year);
  return year === undefined
    ? {}
    : {
        title: `${year} primary calendar`,
        alternates: { canonical: `/elections/${year}/primaries` },
      };
};

const checked = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

const SourceLink = ({ id }: { id: ScheduleSourceId }) => {
  const source = SCHEDULE_SOURCES[id];
  return (
    <a
      href={source.url}
      rel="noopener noreferrer"
      className="text-accent underline underline-offset-2"
    >
      {source.name}
    </a>
  );
};

const PrimariesPage = async ({ params }: { params: Promise<Params> }) => {
  const year = parsePrimaryYear((await params).year);
  if (year === undefined) notFound();
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-3">
        <Link
          href={`/elections/${year}`}
          className="text-sm text-accent underline underline-offset-2"
        >
          All {year} races
        </Link>
        <p className="kicker text-muted">{year} · Primaries</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{year} primary calendar</h1>
        <p className="text-muted">
          Dates as each party or state has set them, linked to the source. A date that hasn&apos;t
          been set says so. Check your state election office before you vote.
        </p>
      </header>
      {hasPresidentialContests(year) && <Presidential />}
      <StatePrimaries year={year} />
      <Sources year={year} />
    </div>
  );
};

const Presidential = () => (
  <section aria-labelledby="presidential-heading" className="flex flex-col gap-4">
    <h2 id="presidential-heading" className="text-xl font-semibold text-ink">
      Presidential nominating contests
    </h2>
    <div className="grid gap-4 md:grid-cols-2">
      {PRESIDENTIAL_CALENDARS_2028.map((calendar) => (
        <PartyCard key={calendar.party} calendar={calendar} />
      ))}
    </div>
    <p className="text-sm text-muted">
      {NEW_HAMPSHIRE_NOTE.text} Source: <SourceLink id={NEW_HAMPSHIRE_NOTE.source} />.
    </p>
  </section>
);

const PartyCard = ({ calendar }: { calendar: PartyCalendar }) => (
  <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
    <h3 className="font-semibold text-ink">{PARTY_TITLE[calendar.party]}</h3>
    <p className="text-sm text-muted">{calendar.status}</p>
    <ol className="flex flex-col">
      {calendar.contests.map((contest) => (
        <li
          key={contest.state}
          className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 border-b border-line last:border-0"
        >
          <span className="text-ink">
            {contest.order}. {stateName(contest.state)} {contest.kind}
          </span>
          <span className="text-sm text-muted">
            {contest.date === undefined ? (
              contestDateText(undefined)
            ) : (
              <time dateTime={contest.date}>{contestDateText(contest.date)}</time>
            )}
          </span>
        </li>
      ))}
    </ol>
    <p className="text-sm text-muted">
      Source: <SourceLink id={calendar.source} />
    </p>
  </div>
);

const StatePrimaries = ({ year }: { year: UpcomingYear }) => {
  const months = byMonth(statePrimaries(year));
  return (
    <section aria-labelledby="state-heading" className="flex flex-col gap-4">
      <h2 id="state-heading" className="text-xl font-semibold text-ink">
        State primaries for {year} races
      </h2>
      {months.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-4 text-muted">
          No {year} state primary dates are listed yet. Electa adds each one when the state&apos;s
          election office publishes it.
        </p>
      ) : (
        months.map(([month, entries]) => (
          <div key={month} className="flex flex-col gap-2">
            <h3 className="kicker text-muted">{formatMonth(month)}</h3>
            <ul className="flex flex-col gap-2">
              {entries.map((entry) => (
                <li
                  key={`${entry.contest.state}-${entry.kind}-${entry.contest.office}`}
                  className="flex flex-col gap-1 rounded-card border border-line bg-surface p-4"
                >
                  <time dateTime={entry.date} className="font-semibold text-ink">
                    {formatDay(entry.date)}
                  </time>
                  <span className="text-ink">{primaryText(entry)}</span>
                  <span className="text-sm text-muted">
                    Source: <SourceLink id={entry.source} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
};

const Sources = ({ year }: { year: UpcomingYear }) => (
  <section aria-labelledby="sources-heading" className="flex flex-col gap-2">
    <h2 id="sources-heading" className="text-xl font-semibold text-ink">
      Sources
    </h2>
    <ul className="flex flex-col gap-1 text-sm text-muted">
      {primarySources(year).map((source) => (
        <li key={source.id}>
          <SourceLink id={source.id} /> (checked{" "}
          <time dateTime={source.checked}>
            {checked.format(new Date(`${source.checked}T00:00:00Z`))}
          </time>
          )
        </li>
      ))}
    </ul>
  </section>
);

export default PrimariesPage;
