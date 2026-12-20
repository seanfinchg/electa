import type { Metadata } from "next";
import Link from "next/link";

import { MAP_OFFICES, OFFICE_TITLE } from "@/app/map/[office]/map-view.ts";
import { hubRows, oldestAsOf } from "@/app/polls/hub.ts";
import { PollsHubList } from "@/app/polls/PollsHubList.tsx";
import { pollsHref } from "@/app/polls/polls-view.ts";
import { PollAttribution } from "@/components/polls/PollAttribution.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { groupByRace } from "@/lib/polls/group.ts";
import { votehubPolls } from "@/lib/sources/votehub/polls.ts";

const ELECTION = ELECTIONS["2026-general"];
const TITLE = `${ELECTION.date.slice(0, 4)} polls`;

export const metadata: Metadata = { title: TITLE, alternates: { canonical: "/polls" } };

// Every race with polls in one list, across offices. Each office's polls are fetched on their
// own, so one failing only removes that office's races.
const PollsPage = async () => {
  const results = await Promise.all(
    MAP_OFFICES.map(async (office) => ({
      office,
      result: await votehubPolls(ELECTION.id, office),
    })),
  );
  const rows = results.flatMap(({ office, result }) =>
    result.ok ? hubRows(office, groupByRace(result.data)) : [],
  );
  const failed = results.flatMap(({ result }) => (result.ok ? [] : [result]));
  const asOf = oldestAsOf(results.map(({ result }) => result));
  // If any office is a saved copy (the live read failed), the credit says so.
  const savedSource = results.find(({ result }) => result.ok && result.source.savedCopy)?.result
    .source;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-ink">{TITLE}</h1>
        <p className="max-w-3xl text-muted">
          Every {ELECTION.name.replace(/ elections?$/, "")} race with published general-election
          polls, with Electa&apos;s polling average where there are enough recent polls. Open a race
          for every poll, a chart over time and how the average is calculated.
        </p>
        <nav aria-label="Polls by office" className="flex flex-wrap gap-x-4 gap-y-1">
          {MAP_OFFICES.map((office) => (
            <Link
              key={office}
              href={pollsHref(office)}
              className="flex min-h-11 items-center text-accent underline underline-offset-2"
            >
              {OFFICE_TITLE[office]} polls
            </Link>
          ))}
          <Link
            href="/polls/past"
            className="flex min-h-11 items-center text-accent underline underline-offset-2"
          >
            Past polls
          </Link>
        </nav>
        {asOf !== undefined && (
          <PollAttribution asOf={asOf} {...(savedSource && { source: savedSource })} />
        )}
      </header>

      {failed.length > 0 && failed[0] !== undefined && (
        <SourceUnavailable source={failed[0].source} reason={failed[0].reason} />
      )}
      {rows.length === 0 ? (
        asOf !== undefined && (
          <p className="rounded-card border border-line bg-surface p-5 text-muted">
            No general-election polls have been published yet.
          </p>
        )
      ) : (
        <PollsHubList rows={rows} />
      )}
    </div>
  );
};

export default PollsPage;
