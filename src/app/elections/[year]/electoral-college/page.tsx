import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ElectorMap } from "@/app/elections/[year]/electoral-college/ElectorMap.tsx";
import {
  electorShapes,
  smallStates,
} from "@/app/elections/[year]/electoral-college/electoral-map.ts";
import { stateShapes } from "@/lib/geo/state-shapes.ts";
import {
  electorAllocation,
  ELECTORS_TO_WIN,
  methodText,
  TOTAL_ELECTORS,
} from "@/lib/schedule/electors.ts";
import { SCHEDULE_SOURCES } from "@/lib/schedule/sources.ts";

type Params = { year: string };

// Only 2028 has a presidential election among the years Electa covers ahead.
const MAP_YEAR = "2028";

export const generateStaticParams = (): Params[] => [{ year: MAP_YEAR }];

export const metadata: Metadata = { title: "2028 Electoral College map" };

const ALLOCATIONS = electorAllocation();
const SHAPES = electorShapes(stateShapes(), ALLOCATIONS);
const SOURCES = [
  SCHEDULE_SOURCES["archives-electoral-allocation"],
  SCHEDULE_SOURCES["census-apportionment-2020"],
];

const checked = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

const ElectoralCollegePage = async ({ params }: { params: Promise<Params> }) => {
  if ((await params).year !== MAP_YEAR) notFound();
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link href="/elections/2028" className="text-sm text-accent underline underline-offset-2">
          All 2028 races
        </Link>
        <p className="kicker text-muted">2028 · President</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">2028 Electoral College</h1>
        <p className="text-lg text-ink">
          {TOTAL_ELECTORS} electors; {ELECTORS_TO_WIN} to win.
        </p>
        <p className="text-muted">
          Each state has as many electors as it has members of Congress, set by the 2020 Census; the
          District of Columbia has three. This map shows how many each state casts. It isn&apos;t a
          forecast and has no results.
        </p>
      </header>
      <ElectorMap
        title="Electoral votes per state for the 2028 presidential election"
        shapes={SHAPES}
        small={smallStates(ALLOCATIONS)}
      />
      <section aria-labelledby="split-heading" className="flex flex-col gap-2">
        <h2 id="split-heading" className="text-xl font-semibold text-ink">
          Maine and Nebraska
        </h2>
        <p className="text-ink">
          Every state but two gives all its electors to the candidate with the most votes statewide.
          Maine and Nebraska give two to the statewide winner and one to the winner of each
          congressional district, so they can split.
        </p>
      </section>
      <section aria-labelledby="table-heading" className="flex flex-col gap-3">
        <h2 id="table-heading" className="text-xl font-semibold text-ink">
          Electoral votes by state
        </h2>
        <p className="text-sm text-muted">In order of state.</p>
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className="p-3 text-start font-medium">
                  State
                </th>
                <th scope="col" className="p-3 text-end font-medium">
                  Electoral votes
                </th>
                <th scope="col" className="p-3 text-start font-medium">
                  How they&apos;re awarded
                </th>
              </tr>
            </thead>
            <tbody>
              {ALLOCATIONS.map((allocation) => (
                <tr key={allocation.state} className="border-b border-line last:border-0">
                  <th scope="row" className="p-3 text-start font-normal text-ink">
                    {allocation.name}
                  </th>
                  <td className="p-3 text-end tabular-nums text-ink">{allocation.electors}</td>
                  <td className="p-3 text-muted">{methodText(allocation)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="sources-heading" className="flex flex-col gap-2">
        <h2 id="sources-heading" className="text-xl font-semibold text-ink">
          Sources
        </h2>
        <ul className="flex flex-col gap-1 text-sm text-muted">
          {SOURCES.map((source) => (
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
    </div>
  );
};

export default ElectoralCollegePage;
