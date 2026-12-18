import Link from "next/link";

import type { ChamberSummary, MajorityPath } from "@/app/live/dashboard.ts";
import { uniqueKeys } from "@/components/races/seat-bar.ts";
import { SeatBar } from "@/components/races/SeatBar.tsx";
import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import type { SourceMeta } from "@/lib/sources/fetch-source.ts";

const standingText = (path: MajorityPath | undefined): string => {
  if (path === undefined) return "";
  if (path.kind === "needs") return `need ${path.seats} more for a majority`;
  return path.kind === "reached" ? "have reached a majority" : "can no longer reach a majority";
};

const standingKeys = (summary: ChamberSummary) =>
  uniqueKeys(summary.standings.map((standing) => standing.label));

// One chamber's balance: seats per party so far, seats not yet decided, the majority line, and
// how many of this year's races have been called.
export const ChamberCard = ({
  summary,
  source,
  asOf,
}: {
  summary: ChamberSummary;
  source: SourceMeta;
  asOf: string;
}) => (
  <section
    aria-labelledby={`chamber-${summary.office}`}
    className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
  >
    <header className="flex items-baseline justify-between gap-3">
      <h2 id={`chamber-${summary.office}`} className="text-lg font-semibold text-ink">
        {summary.title}
      </h2>
      <span className="text-sm text-muted tabular-nums">
        {summary.racesCalled} of {summary.racesTotal} races called
      </span>
    </header>
    <SeatBar
      seats={summary.seats}
      size={summary.size}
      {...(summary.majority === undefined ? {} : { majority: summary.majority })}
    />
    {summary.majority !== undefined && (
      <ul aria-label="Toward a majority" className="flex flex-col gap-1 text-sm text-ink">
        {summary.standings.map((standing, index) => (
          <li key={standingKeys(summary)[index] ?? standing.label}>
            <span className="font-semibold">{standing.label}</span> {standingText(standing.path)}
          </li>
        ))}
      </ul>
    )}
    <p className="text-sm text-muted">
      {summary.office === "house" &&
        "Seats so far are the races called. Undecided seats are races not yet called, runoffs included."}
      {summary.office === "senate" &&
        "Includes seats not up this year. Seats still open are this year's races not yet called, runoffs included. 51 for a majority; at 50–50 the vice president breaks ties."}
      {summary.office === "governor" && "Governors after this election, including those not up."}
    </p>
    <SourceBadge source={source} asOf={asOf} />
    <Link
      href={`/map/${summary.office}`}
      className="mt-auto text-sm font-medium text-accent underline underline-offset-2"
    >
      Open the {summary.title} map
    </Link>
  </section>
);
