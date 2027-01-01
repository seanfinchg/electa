import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OFFICE_TITLE } from "@/app/map/[office]/map-view.ts";
import {
  callDetail,
  electionYear,
  findRace,
  noComparisonText,
  parseRaceId,
  raceTitle,
} from "@/app/races/[id]/race-page.ts";
import { CANDIDATE_ORDER, orderedCandidates } from "@/lib/races/candidate-order.ts";
import { CandidateBars } from "@/components/races/CandidateBars.tsx";
import { CountHistory } from "@/components/races/CountHistory.tsx";
import { RaceLinks } from "@/components/races/RaceLinks.tsx";
import { ResultsDepthPanel } from "@/components/races/ResultsDepthPanel.tsx";
import { RaceStatusChip } from "@/components/races/RaceStatusChip.tsx";
import { DatasetCredit } from "@/components/ui/DatasetCredit.tsx";
import { LiveRefresh } from "@/components/ui/LiveRefresh.tsx";
import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { formatTimestamp } from "@/lib/format/as-of.ts";
import { seatHistory } from "@/lib/history/load.ts";
import { outcomeText, resultHeading } from "@/lib/history/past-result.ts";
import { previousElection, type PreviousElection } from "@/lib/history/previous.ts";
import { historyHref, seatKeyOf } from "@/lib/history/seat.ts";
import { HISTORY_SOURCES } from "@/lib/history/sources.ts";
import { racePollsLink } from "@/lib/races/related-links.ts";
import { resultsDepth } from "@/lib/races/results-depth.ts";
import { toDetail } from "@/lib/races/race-detail.ts";
import { raceId, type Race } from "@/lib/races/types.ts";
import { raceHistory } from "@/lib/results-history/history.ts";
import { countSeries, leaderChanges } from "@/lib/results-history/series.ts";
import { civicRaces } from "@/lib/sources/civicapi/races.ts";
import { votehubPolls } from "@/lib/sources/votehub/polls.ts";
import type { SourceMeta } from "@/lib/sources/fetch-source.ts";
import { SOURCES } from "@/lib/sources/registry.ts";

type Params = { id: string };

const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

// Statewide races (Senate, governor) are prerendered from the source's list at build; House
// seats and any race the build couldn't see render on their first visit. Cache Components needs
// at least one id, so a known race stands in when the source is down at build time. civicRaces
// caches each office's results for a minute, shared with the maps and /live.
const PRERENDERED_OFFICES = ["senate", "governor"] as const;
const FALLBACK_ID = raceId("2026-general", { office: "senate", state: "GA", special: false });

export const generateStaticParams = async (): Promise<Params[]> => {
  const election = ELECTIONS["2026-general"].id;
  const results = await Promise.all(
    PRERENDERED_OFFICES.map((office) => civicRaces(election, office)),
  );
  const ids = results.flatMap((result) =>
    result.ok ? result.data.races.map((race) => race.id) : [],
  );
  return (ids.length > 0 ? ids : [FALLBACK_ID]).map((id) => ({ id }));
};

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { id } = await params;
  const parsed = parseRaceId(id);
  if (parsed === undefined) return { title: "Race not found" };
  const result = await civicRaces(parsed.election, parsed.office);
  const race = result.ok ? findRace(result.data.races, id) : undefined;
  return {
    alternates: { canonical: `/races/${id}` },
    title:
      race === undefined
        ? `2026 ${OFFICE_TITLE[parsed.office]} race`
        : `${raceTitle(race)}: 2026 results`,
  };
};

const RacePage = ({ params }: { params: Promise<Params> }) => (
  <Suspense fallback={<RaceLoading />}>
    <RaceContent params={params} />
  </Suspense>
);

const RaceLoading = () => (
  <div aria-busy="true" className="flex flex-col gap-3">
    <p className="text-muted">Loading race results…</p>
  </div>
);

const RaceContent = async ({ params }: { params: Promise<Params> }) => {
  const { id } = await params;
  const parsed = parseRaceId(id);
  if (parsed === undefined) notFound();
  const { office } = parsed;
  const result = await civicRaces(parsed.election, office);
  const back = (
    <Link href={`/map/${office}`} className="text-sm text-accent underline underline-offset-2">
      All {OFFICE_TITLE[office]} races
    </Link>
  );

  if (!result.ok) {
    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          {back}
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            2026 {OFFICE_TITLE[office]} race
          </h1>
        </header>
        <SourceUnavailable source={result.source} reason={result.reason} />
      </div>
    );
  }

  const race = findRace(result.data.races, id);
  if (race === undefined) notFound();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        {back}
        <h1 className="text-3xl font-bold tracking-tight text-ink">{raceTitle(race)}</h1>
        <p className="text-muted">
          {ELECTIONS[race.election].name} · {OFFICE_TITLE[office]}
        </p>
        <SeatLinks race={race} />
        <LiveRefresh
          everySeconds={60}
          feeds={[{ label: OFFICE_TITLE[office], ok: true, asOf: result.asOf }]}
        />
      </header>
      <CallStatus race={race} asOf={result.asOf} />
      <ResultsDepthPanel depth={resultsDepth(race)} source={result.source.name} />
      <Candidates race={race} />
      <CountMoves race={race} source={result.source.name} />
      <PreviousElectionView race={race} />
      <Sources source={result.source} asOf={result.asOf} />
    </div>
  );
};

const CallStatus = ({ race, asOf }: { race: Race; asOf: string }) => {
  const detail = toDetail(race);
  return (
    <section
      aria-labelledby="call-heading"
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5"
    >
      <h2 id="call-heading" className="text-xl font-semibold text-ink">
        Call
      </h2>
      <RaceStatusChip kind={detail.statusKind} label={detail.statusText} />
      <p className="text-ink">{callDetail(race)}</p>
      <p className="text-sm text-muted">
        {race.percentReporting === undefined
          ? "The source doesn't report how much of the expected vote is counted."
          : `${percent.format(race.percentReporting)}% of the expected vote counted, per the source's estimate.`}
      </p>
      <p className="text-sm text-muted">
        Calls are made by the civicAPI decision desk, not by Electa. civicAPI doesn&apos;t publish
        when it called a race; this status is as of its {formatTimestamp(asOf)} update.
      </p>
    </section>
  );
};

const Candidates = ({ race }: { race: Race }) => {
  const { candidates } = toDetail({ ...race, candidates: orderedCandidates(race.candidates) });
  return (
    <section aria-labelledby="candidates-heading" className="flex flex-col gap-3">
      <h2 id="candidates-heading" className="text-xl font-semibold text-ink">
        Candidates
      </h2>
      <p className="text-sm text-muted">
        {CANDIDATE_ORDER} Votes and shares are as reported so far; they are not certified results.
      </p>
      {candidates.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-muted">
          No candidates reported yet.
        </p>
      ) : (
        <div className="rounded-card border border-line bg-surface p-5">
          <CandidateBars candidates={candidates} limit={candidates.length} />
        </div>
      )}
    </section>
  );
};

// Read from Electa's own store of the source's updates (E-20); a store that can't be read only
// hides this section's chart, never the live results above it.
const CountMoves = async ({ race, source }: { race: Race; source: string }) => {
  const history = await raceHistory(race.election, race.id);
  return (
    <section aria-labelledby="moves-heading" className="flex flex-col gap-3">
      <h2 id="moves-heading" className="text-xl font-semibold text-ink">
        How the count moved
      </h2>
      {history.ok ? (
        <CountHistory
          points={countSeries(history.data)}
          changes={leaderChanges(countSeries(history.data))}
          source={source}
        />
      ) : (
        <p className="text-muted">
          Electa&apos;s record of earlier updates can&apos;t be read right now. The results above
          are current.
        </p>
      )}
    </section>
  );
};

// The seat's other views. Polls come from the same hourly VoteHub cache the poll pages read; if
// it can't be read the link goes to the office's polls instead of hiding.
const SeatLinks = async ({ race }: { race: Race }) => {
  const polls = await votehubPolls(race.election, race.key.office);
  const polled = polls.ok ? polls.data.map((poll) => poll.race) : undefined;
  return (
    <RaceLinks
      label="More on this seat"
      links={[
        { href: historyHref(race.key), label: "Past results for this seat" },
        racePollsLink(race.key, polled),
      ]}
    />
  );
};

const PreviousElectionView = async ({ race }: { race: Race }) => {
  const history = await seatHistory(race.key.office, seatKeyOf(race.key));
  const seatResults = history.ok ? history.results : [];
  const previous = previousElection(
    seatResults,
    race.key,
    electionYear(ELECTIONS[race.election].date),
  );
  return (
    <section aria-labelledby="previous-heading" className="flex flex-col gap-3">
      <h2 id="previous-heading" className="text-xl font-semibold text-ink">
        Last time
      </h2>
      <LastTime readable={history.ok} previous={previous} />
    </section>
  );
};

const LastTime = ({ readable, previous }: { readable: boolean; previous: PreviousElection }) => {
  if (!readable)
    return <p className="text-muted">Past results for this seat can&apos;t be read right now.</p>;
  if (previous.kind !== "found") return <p className="text-muted">{noComparisonText(previous)}</p>;
  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-surface p-5">
      <p className="font-semibold text-ink">{resultHeading(previous.result)}</p>
      <p className="text-ink">{outcomeText(previous.result)}.</p>
      <DatasetCredit sources={[HISTORY_SOURCES[previous.result.source]]} />
    </div>
  );
};

const Sources = ({ source, asOf }: { source: SourceMeta; asOf: string }) => {
  const info = SOURCES.find((entry) => entry.id === source.id);
  return (
    <section aria-labelledby="sources-heading" className="flex flex-col gap-2">
      <h2 id="sources-heading" className="text-xl font-semibold text-ink">
        Sources
      </h2>
      <SourceBadge source={source} asOf={asOf} />
      {info !== undefined && <p className="text-sm text-muted">{info.attribution}</p>}
      <p className="text-sm text-muted">
        Votes, shares, the share of the expected vote counted and the call all come from this
        source. See{" "}
        <Link href="/sources" className="text-accent underline underline-offset-2">
          every source Electa uses
        </Link>
        .
      </p>
    </section>
  );
};

export default RacePage;
