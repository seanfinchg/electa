import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  CONTEST_OFFICE_TITLE,
  contestTitle,
  DATE_LABEL,
  ELECTION_YEARS,
  formatDay,
  groupByOffice,
  houseByState,
  isUpcomingYear,
  NO_CANDIDATES_TEXT,
  parseElectionYear,
  pastResultsHref,
  sourcesUsed,
  splitShared,
  stateName,
  statusNote,
  upcomingElection,
  type OfficeGroup,
} from "@/app/elections/[year]/year-view.ts";
import { LinkCard } from "@/components/ui/LinkCard.tsx";
import { TabLinks } from "@/components/ui/TabLinks.tsx";
import type { Contest, UpcomingElection } from "@/lib/schedule/calendar.ts";
import { SCHEDULE_SOURCES, type ScheduleSourceId } from "@/lib/schedule/sources.ts";

type Params = { year: string };

// Every year is static: the calendar only changes with a commit.
export const generateStaticParams = (): Params[] =>
  ELECTION_YEARS.map((year) => ({ year: String(year) }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const year = parseElectionYear((await params).year);
  return year === undefined
    ? {}
    : { title: `${year} elections`, alternates: { canonical: `/elections/${year}` } };
};

const TABS = ELECTION_YEARS.map((year) => ({ href: `/elections/${year}`, label: String(year) }));

const ElectionYearPage = async ({ params }: { params: Promise<Params> }) => {
  const year = parseElectionYear((await params).year);
  if (year === undefined) notFound();
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="kicker text-muted">Elections by year</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{year} elections</h1>
        <TabLinks label="Election year" links={TABS} current={`/elections/${year}`} />
      </header>
      {isUpcomingYear(year) ? <Upcoming election={upcomingElection(year)} /> : <Current />}
    </div>
  );
};

// 2026 already has its own live pages; the hub points to them.
const CURRENT_LINKS = [
  { href: "/live", title: "Election night dashboard", body: "Chamber control and race calls." },
  { href: "/map/senate", title: "Results map", body: "Senate, governor and House results." },
  { href: "/polls/senate", title: "Polls", body: "Polls for each 2026 race." },
  { href: "/shifts/senate", title: "How races shifted", body: "Each seat against its last race." },
] as const;

const Current = () => (
  <section aria-labelledby="current-heading" className="flex flex-col gap-4">
    <h2 id="current-heading" className="text-xl font-semibold text-ink">
      2026 midterm elections, November 3, 2026
    </h2>
    <div className="grid gap-4 sm:grid-cols-2">
      {CURRENT_LINKS.map((link) => (
        <LinkCard key={link.href} href={link.href}>
          <h3 className="font-serif text-lg font-semibold text-ink">{link.title}</h3>
          <p className="mt-1 text-muted">{link.body}</p>
        </LinkCard>
      ))}
    </div>
  </section>
);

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

const Upcoming = ({ election }: { election: UpcomingElection }) => {
  const groups = groupByOffice(election.contests);
  return (
    <>
      <section aria-labelledby="summary-heading" className="flex flex-col gap-2">
        <h2 id="summary-heading" className="text-xl font-semibold text-ink">
          Election Day: {formatDay(election.date)}
        </h2>
        <p className="text-sm text-muted">
          Source: <SourceLink id={election.dateSource} />. Some states vote on other dates; each
          race lists its own.
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-ink">
          {groups.map((group) => (
            <li key={group.office}>
              <a href={`#${group.office}`} className="underline underline-offset-2">
                {CONTEST_OFFICE_TITLE[group.office]}: {group.contests.length}
              </a>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">{NO_CANDIDATES_TEXT}</p>
        <Link
          href={`/elections/${election.year}/primaries`}
          className="text-accent underline underline-offset-2"
        >
          {election.year} primary calendar
        </Link>
      </section>
      {groups.map((group) => (
        <OfficeSection key={group.office} group={group} />
      ))}
      <ScheduleSources election={election} />
    </>
  );
};

const OfficeSection = ({ group }: { group: OfficeGroup }) => (
  <section
    aria-labelledby={`${group.office}-heading`}
    id={group.office}
    className="flex flex-col gap-3"
  >
    <h2 id={`${group.office}-heading`} className="text-xl font-semibold text-ink">
      {CONTEST_OFFICE_TITLE[group.office]}{" "}
      <span className="font-normal text-muted">
        ({group.contests.length} {group.contests.length === 1 ? "race" : "races"})
      </span>
    </h2>
    {group.office === "house" ? (
      <HouseSeats contests={group.contests} />
    ) : (
      <Contests contests={group.contests} />
    )}
  </section>
);

const contestKey = (contest: Contest) => `${contest.state}-${String(contest.special)}`;

const Contests = ({ contests }: { contests: readonly Contest[] }) => {
  const { shared, own } = splitShared(contests);
  const [first] = shared;
  return (
    <>
      {first !== undefined && (
        <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
          <DateList contest={first} />
          <p className="text-sm text-muted">
            {first.office === "senate"
              ? "Regular elections for each class III seat:"
              : "Regular elections in:"}
          </p>
          <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {shared.map((contest) => (
              <SharedRow key={contestKey(contest)} contest={contest} />
            ))}
          </ul>
          <p className="text-sm text-muted">
            Source: <SourceLink id={first.basis} />
          </p>
        </div>
      )}
      {own.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {own.map((contest) => (
            <ContestCard key={contestKey(contest)} contest={contest} />
          ))}
        </ul>
      )}
    </>
  );
};

const SharedRow = ({ contest }: { contest: Contest }) => {
  const past = pastResultsHref(contest);
  return (
    <li className="flex min-h-11 items-center justify-between gap-3 border-b border-line">
      <span className="text-ink">{stateName(contest.state)}</span>
      {past !== undefined && (
        <Link href={past} className="text-sm text-accent underline underline-offset-2">
          Past results
        </Link>
      )}
    </li>
  );
};

const DateList = ({ contest }: { contest: Contest }) => (
  <dl className="flex flex-col gap-1 text-sm">
    {contest.dates.map((date) => (
      <div key={date.kind} className="flex flex-wrap gap-x-2">
        <dt className="text-muted">{DATE_LABEL[date.kind]}:</dt>
        <dd className="text-ink">
          <time dateTime={date.date}>{formatDay(date.date)}</time>
        </dd>
      </div>
    ))}
    <div className="flex flex-wrap gap-x-2">
      <dt className="text-muted">Candidates:</dt>
      <dd className="text-ink">None yet</dd>
    </div>
  </dl>
);

const ContestCard = ({ contest }: { contest: Contest }) => {
  const past = pastResultsHref(contest);
  const note = statusNote(contest);
  return (
    <li className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4">
      <h3 className="font-semibold text-ink">{contestTitle(contest)}</h3>
      {note !== undefined && <p className="text-sm text-warn">{note}</p>}
      <DateList contest={contest} />
      {contest.office === "president" && (
        <Link
          href="/elections/2028/electoral-college"
          className="text-sm text-accent underline underline-offset-2"
        >
          Electoral College: 538 electors, 270 to win
        </Link>
      )}
      <p className="text-sm text-muted">
        Source: <SourceLink id={contest.basis} />
        {past !== undefined && (
          <>
            {" · "}
            <Link href={past} className="text-accent underline underline-offset-2">
              Past results for this seat
            </Link>
          </>
        )}
      </p>
    </li>
  );
};

const HouseSeats = ({ contests }: { contests: readonly Contest[] }) => (
  <>
    <p className="text-sm text-muted">
      Every seat, by the 2020 Census apportionment. District lines can change before 2028; each
      state page shows the seats as of the last election.
    </p>
    <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
      {houseByState(contests).map((entry) => (
        <li key={entry.state} className="flex justify-between gap-3 border-b border-line py-2">
          <Link
            href={`/states/${entry.state.toLowerCase()}`}
            className="text-ink underline underline-offset-2"
          >
            {entry.name}
          </Link>
          <span className="text-muted tabular-nums">
            {entry.atLarge ? "1 seat (at large)" : `${entry.seats} seats`}
          </span>
        </li>
      ))}
    </ul>
  </>
);

const checked = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

const ScheduleSources = ({ election }: { election: UpcomingElection }) => (
  <section aria-labelledby="sources-heading" className="flex flex-col gap-2">
    <h2 id="sources-heading" className="text-xl font-semibold text-ink">
      Sources
    </h2>
    <p className="text-sm text-muted">
      Electa copies these dates and seat lists from the sources below and checks them by hand; the
      date checked is when it last did. Dates can change: the official source is the authority.
    </p>
    <ul className="flex flex-col gap-1 text-sm text-muted">
      {sourcesUsed(election).map((source) => (
        <li key={source.id}>
          <a
            href={source.url}
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-2"
          >
            {source.name}
          </a>{" "}
          (checked{" "}
          <time dateTime={source.checked}>
            {checked.format(new Date(`${source.checked}T00:00:00Z`))}
          </time>
          )
        </li>
      ))}
    </ul>
  </section>
);

export default ElectionYearPage;
