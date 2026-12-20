import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PastPollsCredit, PastPollsUnavailable } from "@/components/polls/PastPollsCredit.tsx";
import { PollTrendChart } from "@/components/polls/PollTrendChart.tsx";
import { pastPolls } from "@/lib/past-polls/load.ts";
import type { PastPollRace } from "@/lib/past-polls/schema.ts";
import {
  averageInput,
  candidateNames,
  formatActual,
  pastPollsHref,
  raceTitle,
  resultHref,
} from "@/lib/past-polls/view.ts";
import { AVERAGE_METHOD, formatAverage, pollAverage } from "@/lib/polls/average.ts";
import { formatFieldDates, formatShare } from "@/lib/polls/format.ts";
import { trendSeries } from "@/lib/polls/trend.ts";

type Params = { cycle: string; race: string };

// The newest cycle is built ahead of time; earlier races render on their first visit and are then
// cached, since the file only changes with a rebuild.
export const generateStaticParams = async (): Promise<Params[]> => {
  const polls = await pastPolls();
  const newest = polls.ok ? polls.races[0]?.cycle : undefined;
  const params = polls.ok
    ? polls.races
        .filter((race) => race.cycle === newest)
        .map((race) => ({ cycle: String(race.cycle), race: race.slug }))
    : [];
  return params.length > 0 ? params : [{ cycle: "2022", race: "none" }];
};

const findRace = async (cycle: string, slug: string) => {
  const polls = await pastPolls();
  if (!polls.ok) return { polls, race: undefined };
  return {
    polls,
    race: polls.races.find((race) => String(race.cycle) === cycle && race.slug === slug),
  };
};

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { cycle, race: slug } = await params;
  const { race } = await findRace(cycle, slug);
  return race === undefined
    ? {}
    : {
        title: `${raceTitle(race)} polls`,
        alternates: { canonical: `/polls/past/${cycle}/${slug}` },
      };
};

const PastRacePage = async ({ params }: { params: Promise<Params> }) => {
  const { cycle, race: slug } = await params;
  const { polls, race } = await findRace(cycle, slug);
  if (polls.ok && race === undefined) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={pastPollsHref(Number(cycle))}
        className="flex min-h-11 w-fit items-center text-accent underline underline-offset-2"
      >
        All {cycle} polls
      </Link>
      {race === undefined ? (
        !polls.ok && <PastPollsUnavailable reason={polls.reason} />
      ) : (
        <PastRace race={race} />
      )}
    </div>
  );
};

const PastRace = ({ race }: { race: PastPollRace }) => {
  const inputs = race.polls.map((poll) => averageInput(race, poll));
  const names = candidateNames(race);
  const series = trendSeries(inputs);
  const average = pollAverage(inputs, names);
  const latest = average?.latest;
  const result = resultHref(race);
  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-ink">{raceTitle(race)}</h1>
        <p className="max-w-3xl text-muted">
          {race.polls.length} {race.polls.length === 1 ? "poll question" : "poll questions"} from
          the weeks before Election Day (
          {formatFieldDates({ startDate: race.electionDate, endDate: race.electionDate })}), newest
          first by the median day of fieldwork, the only date the source gives. Each poll shows the
          shares of the election&apos;s top two finishers only; the source doesn&apos;t say who was
          asked (likely or registered voters) and doesn&apos;t list other answers.
        </p>
        <PastPollsCredit />
      </header>

      <section
        aria-labelledby="result-heading"
        className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
      >
        <h2 id="result-heading" className="text-xl font-semibold text-ink">
          Result and Electa&apos;s final average
        </h2>
        <table className="w-full max-w-xl text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="py-1 font-normal">
                Candidate
              </th>
              <th scope="col" className="py-1 font-normal">
                Party (538)
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                Final average
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                Result
              </th>
            </tr>
          </thead>
          <tbody className="text-ink">
            {race.candidates.map((candidate, index) => (
              <tr key={candidate.name} className="border-t border-line">
                <th scope="row" className="py-2 font-medium">
                  {candidate.name}
                </th>
                <td className="py-2">{candidate.party}</td>
                <td className="py-2 text-right tabular-nums">
                  {latest === undefined ? "No average" : formatAverage(latest.values[index] ?? 0)}
                </td>
                <td className="py-2 text-right tabular-nums">{formatActual(candidate.actual)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-muted">
          Candidates in the source&apos;s order: the top two finishers, the Democrat first in a race
          between a Democrat and a Republican. Result shares are 538&apos;s.{" "}
          {latest === undefined
            ? `No average: it needs polls from at least ${AVERAGE_METHOD.minPollsters} pollsters within ${AVERAGE_METHOD.windowDays} days of each other.`
            : `The average is as of ${formatFieldDates({ startDate: latest.date, endDate: latest.date })}, from ${latest.pollIds.length} polls, by the method on Electa's current poll pages, dated by each poll's median field day. It is arithmetic on published polls, not a forecast.`}
        </p>
        {result !== undefined && (
          <Link
            href={result}
            className="flex min-h-11 w-fit items-center text-accent underline underline-offset-2"
          >
            Full results for this {race.office === "president" ? "election" : "seat"}
          </Link>
        )}
      </section>

      {series !== undefined && <PollTrendChart series={series} average={average} />}

      <section aria-labelledby="polls-heading" className="flex flex-col gap-2">
        <h2 id="polls-heading" className="text-xl font-semibold text-ink">
          Every poll
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-xl text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th scope="col" className="py-1 font-normal">
                  Pollster
                </th>
                <th scope="col" className="py-1 font-normal">
                  Median field day
                </th>
                {race.candidates.map((candidate) => (
                  <th key={candidate.name} scope="col" className="py-1 text-right font-normal">
                    {candidate.name}
                  </th>
                ))}
                <th scope="col" className="py-1 font-normal ps-4">
                  Mode
                </th>
                <th scope="col" className="py-1 font-normal">
                  Partisan flag (538)
                </th>
              </tr>
            </thead>
            <tbody className="text-ink">
              {race.polls.map((poll) => (
                <tr key={poll.id} className="border-t border-line">
                  <td className="py-2">{poll.pollster}</td>
                  <td className="py-2">
                    {formatFieldDates({ startDate: poll.date, endDate: poll.date })}
                  </td>
                  {poll.shares.map((value, index) => (
                    <td key={race.candidates[index]?.name} className="py-2 text-right tabular-nums">
                      {formatShare(value)}
                    </td>
                  ))}
                  <td className="py-2 ps-4">{poll.methodology ?? "Not given"}</td>
                  <td className="py-2">{poll.partisan ?? "None"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
};

export default PastRacePage;
