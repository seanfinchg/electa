import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { delegationText, seatLine } from "@/app/states/[state]/state-view.ts";
import { DatasetCredit } from "@/components/ui/DatasetCredit.tsx";
import { LinkCard } from "@/components/ui/LinkCard.tsx";
import type { StateInfo } from "@/lib/geo/states.ts";
import { stateHistory } from "@/lib/history/load.ts";
import { resultHeading } from "@/lib/history/past-result.ts";
import { seatSlug } from "@/lib/history/seat.ts";
import { HISTORY_SOURCES, sourcesOf } from "@/lib/history/sources.ts";
import { stateSummary, type LatestSeat } from "@/lib/history/state-summary.ts";
import { stateFromSlug, voteStates } from "@/lib/vote/vote-info.ts";

type Params = { state: string };

export const generateStaticParams = () =>
  voteStates().map((state) => ({ state: state.postal.toLowerCase() }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const info = stateFromSlug((await params).state);
  return info === undefined
    ? {}
    : {
        title: `${info.name}: seats, results and voting`,
        alternates: { canonical: `/states/${info.postal.toLowerCase()}` },
      };
};

const StatePage = async ({ params }: { params: Promise<Params> }) => {
  const info = stateFromSlug((await params).state);
  if (info === undefined) notFound();
  return <StateOverview state={info} />;
};

const historyHref = (seat: LatestSeat) => `/races/history/${seatSlug(seat.office, seat.seat)}`;

const StateOverview = async ({ state }: { state: StateInfo }) => {
  const [senate, governor, house] = await Promise.all([
    stateHistory("senate", state.postal),
    stateHistory("governor", state.postal),
    stateHistory("house", state.postal),
  ]);
  const summary = stateSummary(
    {
      senate: senate.ok ? senate.seats : {},
      governor: governor.ok ? governor.seats : {},
      house: house.ok ? house.seats : {},
    },
    state.postal,
  );
  const shown = [
    ...summary.senate,
    ...(summary.governor === undefined ? [] : [summary.governor]),
    ...summary.house,
  ].map((seat) => seat.result);
  const missing = [senate, governor, house].some((history) => !history.ok);
  const slug = state.postal.toLowerCase();

  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-3xl flex-col gap-3">
        <Link href="/states" className="w-fit text-sm text-accent underline underline-offset-2">
          All states
        </Link>
        <p className="kicker text-muted">State</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{state.name}</h1>
        <p className="text-muted">
          Who won each of {state.name}&apos;s Senate seats, its governorship and its House districts
          at the last election in Electa&apos;s historical data, with links to every past result and
          to official voting information.
        </p>
        {shown.length > 0 && <DatasetCredit sources={sourcesOf(shown)} />}
        {missing && (
          <p className="rounded-card border border-line bg-surface-2 p-3 text-sm text-muted">
            Some past results couldn&apos;t be loaded, so parts of this page are missing. See{" "}
            <a
              href={HISTORY_SOURCES["cks-candidates"].url}
              rel="noopener noreferrer"
              className="text-accent underline underline-offset-2"
            >
              the source
            </a>
            .
          </p>
        )}
      </header>

      <nav aria-label={`More about ${state.name}`} className="grid gap-4 sm:grid-cols-3">
        <LinkCard href={`/vote/${slug}`}>
          <h2 className="font-serif text-lg font-semibold text-ink">How to vote</h2>
          <p className="mt-1 text-sm text-muted">Official registration, mail and polling links.</p>
        </LinkCard>
        <LinkCard href="/map/senate">
          <h2 className="font-serif text-lg font-semibold text-ink">2026 results</h2>
          <p className="mt-1 text-sm text-muted">The live Senate, governor and House maps.</p>
        </LinkCard>
        <LinkCard href="/shifts/senate">
          <h2 className="font-serif text-lg font-semibold text-ink">How seats shifted</h2>
          <p className="mt-1 text-sm text-muted">Each seat&apos;s margin against the last time.</p>
        </LinkCard>
        <LinkCard href={`/president/state/${slug}`}>
          <h2 className="font-serif text-lg font-semibold text-ink">Presidential results</h2>
          <p className="mt-1 text-sm text-muted">The state&apos;s popular vote since 1976.</p>
        </LinkCard>
      </nav>

      <section aria-labelledby="statewide-heading" className="flex flex-col gap-3">
        <h2 id="statewide-heading" className="text-xl font-semibold text-ink">
          Senate and governor
        </h2>
        {summary.senate.length === 0 && summary.governor === undefined ? (
          <p className="text-muted">No Senate or governor results in the data for this state.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-3">
            {summary.senate.map((seat) => (
              <SeatCard
                key={`senate-${seat.senateClass ?? "special"}`}
                seat={seat}
                title={`Senate, class ${seat.senateClass ?? ""}`}
              />
            ))}
            {summary.governor !== undefined && (
              <SeatCard seat={summary.governor} title="Governor" />
            )}
          </ul>
        )}
      </section>

      <HouseDelegation summary={summary} stateName={state.name} />
    </div>
  );
};

const SeatCard = ({ seat, title }: { seat: LatestSeat; title: string }) => {
  const line = seatLine(seat.result);
  return (
    <li className="flex flex-col gap-1 rounded-card border border-line bg-surface p-4">
      <h3 className="font-semibold text-ink">{title}</h3>
      <p className="text-sm text-muted">Last election: {resultHeading(seat.result)}</p>
      <p className="text-ink">{line.winner}</p>
      <p className="text-sm text-muted">Lead: {line.lead}</p>
      <Link
        href={historyHref(seat)}
        className="mt-2 flex min-h-11 w-fit items-center text-sm text-accent underline underline-offset-2"
      >
        Every past result
      </Link>
    </li>
  );
};

const HouseDelegation = ({
  summary,
  stateName,
}: {
  summary: ReturnType<typeof stateSummary>;
  stateName: string;
}) => (
  <section aria-labelledby="house-heading" className="flex flex-col gap-3">
    <h2 id="house-heading" className="text-xl font-semibold text-ink">
      House delegation
    </h2>
    {summary.houseYear === undefined ? (
      <p className="text-muted">No House results in the data for {stateName}.</p>
    ) : (
      <>
        <p className="text-ink">
          {summary.house.length} {summary.house.length === 1 ? "district" : "districts"} elected in{" "}
          {summary.houseYear}
          {summary.delegation.length === 0 ? "" : `: ${delegationText(summary.delegation)}`}.
        </p>
        <p className="text-sm text-muted">
          In district order. Lead is the winner&apos;s margin over the runner-up, in points of all
          votes. Lines may have changed since; see each district&apos;s history.
        </p>
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-md text-start text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className="p-3 text-start font-medium">
                  District
                </th>
                <th scope="col" className="p-3 text-start font-medium">
                  Winner
                </th>
                <th scope="col" className="p-3 text-end font-medium">
                  Lead
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.house.map((seat) => {
                const line = seatLine(seat.result);
                return (
                  <tr key={seat.seat} className="border-b border-line last:border-b-0">
                    <th scope="row" className="p-3 text-start font-normal">
                      <Link
                        href={historyHref(seat)}
                        className="text-accent underline underline-offset-2"
                      >
                        {seat.seat}
                      </Link>
                    </th>
                    <td className="p-3 text-ink">{line.winner}</td>
                    <td className="p-3 text-end whitespace-nowrap tabular-nums text-ink">
                      {line.lead}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    )}
  </section>
);

export default StatePage;
