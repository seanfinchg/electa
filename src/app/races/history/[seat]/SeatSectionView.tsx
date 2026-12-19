import Chip from "@mui/material/Chip";
import Link from "next/link";

import { barCandidates, outcomeText, resultHeading } from "@/lib/history/past-result.ts";
import { CandidateBars } from "@/components/races/CandidateBars.tsx";
import type { PastResult, SeatSection } from "@/lib/history/seat.ts";

const votes = new Intl.NumberFormat("en-US");

// A link to the polls published before one election (E-44), on the card for that election only,
// so it never suggests the polls belong to a district drawn on other lines.
export type PollLink = { href: string; label: string };

const PastResultCard = ({ result, polls }: { result: PastResult; polls: readonly PollLink[] }) => (
  <article
    aria-label={resultHeading(result)}
    className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
  >
    <header className="flex flex-col gap-1">
      <h3 className="text-lg font-semibold text-ink">{resultHeading(result)}</h3>
      <p className="text-sm text-muted">{outcomeText(result)}</p>
    </header>
    <CandidateBars candidates={barCandidates(result)} limit={result.candidates.length} />
    <p className="text-xs text-muted tabular-nums">
      {result.otherVotes === undefined
        ? ""
        : `Other candidates and write-ins: ${votes.format(result.otherVotes)} votes. `}
      {result.totalVotes === undefined
        ? "Total votes not reported."
        : `Total: ${votes.format(result.totalVotes)} votes.`}
    </p>
    {result.source === "ciftci-wikipedia" && result.sourceUrl !== undefined && (
      <p className="text-xs text-muted">
        Result per{" "}
        <a
          href={result.sourceUrl}
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2"
        >
          Wikipedia
        </a>{" "}
        (CC BY-SA 4.0), via the Elections Archive.
      </p>
    )}
    {result.source === "ciftci" && result.sourceUrl !== undefined && (
      <p className="text-xs text-muted">
        Figures from{" "}
        <a
          href={result.sourceUrl}
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2"
        >
          {result.sourceName ?? "the source"}
        </a>
        , via the Elections Archive.
      </p>
    )}
    {polls.map((poll) => (
      <Link
        key={poll.href}
        href={poll.href}
        className="w-fit text-sm text-accent underline underline-offset-2"
      >
        {poll.label}
      </Link>
    ))}
  </article>
);

// One block of a seat's history: a Senate class, one census's House lines, or a governorship.
export const SeatSectionView = ({
  section,
  breakLabel,
  pollsFor,
}: {
  section: SeatSection;
  pollsFor: (result: PastResult) => readonly PollLink[];
  // Shown above the section when it starts a new set of district lines.
  breakLabel?: string;
}) => (
  <section aria-labelledby={section.id} className="flex flex-col gap-3">
    {breakLabel !== undefined && (
      <div className="flex items-center gap-3">
        <hr aria-hidden="true" className="flex-1 border-line" />
        <Chip
          size="small"
          variant="outlined"
          label={breakLabel}
          className="border-warn font-medium text-warn"
        />
        <hr aria-hidden="true" className="flex-1 border-line" />
      </div>
    )}
    <header className="flex flex-col gap-1">
      <h2 id={section.id} className="text-xl font-semibold text-ink">
        {section.heading}
      </h2>
      {section.note !== undefined && <p className="text-sm text-muted">{section.note}</p>}
    </header>
    <ul className="grid gap-4 md:grid-cols-2">
      {section.results.map((result) => (
        <li
          key={`${result.year}-${result.special}-${result.runoff}-${result.candidates[0]?.name ?? ""}`}
        >
          <PastResultCard result={result} polls={pollsFor(result)} />
        </li>
      ))}
    </ul>
  </section>
);
