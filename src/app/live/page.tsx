import type { Metadata } from "next";

import { CallFeed } from "@/app/live/CallFeed.tsx";
import { callItems } from "@/app/live/call-feed.ts";
import { ChamberCard } from "@/app/live/ChamberCard.tsx";
import { ClosestRaces } from "@/app/live/ClosestRaces.tsx";
import { chamberSummary, closestRaces, uncountedRaces } from "@/app/live/dashboard.ts";
import { MAP_OFFICES, OFFICE_TITLE } from "@/app/map/[office]/map-view.ts";
import { LiveRefresh } from "@/components/ui/LiveRefresh.tsx";
import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { civicRaces } from "@/lib/sources/civicapi/races.ts";
import { CIVICAPI } from "@/lib/sources/civicapi/source.ts";

export const metadata: Metadata = {
  title: "2026 election night: live results",
  alternates: { canonical: "/live" },
};

const CLOSEST_SHOWN = 8;

// Senate and House first (control of Congress), then governors. The display order is fixed,
// whatever the results say.
const CHAMBERS = ["senate", "house", "governor"] as const;

const LivePage = async () => {
  const election = ELECTIONS["2026-general"];
  const results = await Promise.all(
    MAP_OFFICES.map(async (office) => ({ office, result: await civicRaces(election.id, office) })),
  );
  const answered = results.flatMap(({ office, result }) =>
    result.ok ? [{ office, results: result.data, asOf: result.asOf, source: result.source }] : [],
  );
  const missing = results.flatMap(({ office, result }) => (result.ok ? [] : [office]));
  // Lists that mix offices show the oldest of their update times: all of it is at least that fresh.
  const oldestAsOf = answered.map((entry) => entry.asOf).toSorted()[0];
  // If any office is a saved copy (the live read failed), the mixed lists say so.
  const listSource = answered.find((entry) => entry.source.savedCopy)?.source ?? CIVICAPI;
  const closest = closestRaces(answered, CLOSEST_SHOWN);
  const uncounted = uncountedRaces(answered);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          {election.name}: live results
        </h1>
        <p className="max-w-3xl text-muted">
          Control of the Senate, the House and governors&apos; offices, every race call as it comes
          in, and the closest races still being counted. Calls are made by the civicAPI decision
          desk, not by Electa.
        </p>
        <LiveRefresh
          everySeconds={60}
          feeds={results.map(({ office, result }) =>
            result.ok
              ? { label: OFFICE_TITLE[office], ok: true, asOf: result.asOf }
              : { label: OFFICE_TITLE[office], ok: false },
          )}
        />
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {CHAMBERS.map((office) => {
          const { result } = results.find((entry) => entry.office === office) ?? {};
          if (result === undefined) return null;
          return result.ok ? (
            <ChamberCard
              key={office}
              summary={chamberSummary({ office, results: result.data })}
              source={result.source}
              asOf={result.asOf}
            />
          ) : (
            <section key={office} aria-label={OFFICE_TITLE[office]} className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold text-ink">{OFFICE_TITLE[office]}</h2>
              <SourceUnavailable source={result.source} reason={result.reason} />
            </section>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="calls-heading" className="flex flex-col gap-3">
          <h2 id="calls-heading" className="text-xl font-semibold text-ink">
            Race calls
          </h2>
          <p className="text-sm text-muted">
            Newest first while this page is open. civicAPI doesn&apos;t publish when it called each
            race, so calls already made when you opened the page are listed by office (Senate,
            governor, House) and then by race name.
          </p>
          <CallFeed calls={callItems(answered)} />
          {oldestAsOf !== undefined && <SourceBadge source={listSource} asOf={oldestAsOf} />}
        </section>

        <section aria-labelledby="closest-heading" className="flex flex-col gap-3">
          <h2 id="closest-heading" className="text-xl font-semibold text-ink">
            Closest uncalled races
          </h2>
          <p className="text-sm text-muted">
            Races not yet called, with the smallest lead between the top two candidates first.
            {uncounted > 0 && ` ${uncounted} uncalled races have no votes counted yet.`}
          </p>
          <ClosestRaces races={closest} />
          {oldestAsOf !== undefined && <SourceBadge source={listSource} asOf={oldestAsOf} />}
        </section>
      </div>

      {missing.length > 0 && (
        <p className="text-sm text-muted">
          Not included above while their source is unavailable:{" "}
          {missing.map((office) => OFFICE_TITLE[office]).join(", ")}.
        </p>
      )}
    </div>
  );
};

export default LivePage;
