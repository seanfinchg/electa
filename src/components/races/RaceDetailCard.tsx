import Chip from "@mui/material/Chip";
import Link from "next/link";

import { CandidateBars } from "@/components/races/CandidateBars.tsx";
import type { RaceDetail } from "@/lib/races/race-detail.ts";

const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

const STATUS_CLASS: Readonly<Record<RaceDetail["statusKind"], string>> = {
  called: "border-ok text-ok",
  runoff: "border-warn text-warn",
  "not-called": "border-line text-muted",
};

// One race, in full: status with its caller, share of the expected vote counted, and every
// candidate's share so far, with a link to the seat's past results.
export const RaceDetailCard = ({ race }: { race: RaceDetail }) => (
  <article aria-label={race.title} className="flex flex-col gap-3">
    <header className="flex flex-col gap-2">
      <h3 className="text-lg font-semibold text-ink">{race.title}</h3>
      <div className="flex flex-wrap items-center gap-2">
        <Chip
          size="small"
          variant="outlined"
          label={race.statusText}
          className={`w-fit font-medium ${STATUS_CLASS[race.statusKind]}`}
        />
        <span className="text-sm text-muted">
          {race.percentReporting === undefined
            ? "Share counted not reported"
            : `${percent.format(race.percentReporting)}% of expected vote counted`}
        </span>
      </div>
    </header>
    {race.candidates.length === 0 ? (
      <p className="text-sm text-muted">No candidates reported yet.</p>
    ) : (
      <CandidateBars candidates={race.candidates} />
    )}
    <Link
      href={race.historyHref}
      aria-label={`Past results: ${race.title}`}
      className="inline-flex min-h-11 w-fit items-center text-sm text-accent underline underline-offset-2"
    >
      Past results for this seat
    </Link>
  </article>
);
