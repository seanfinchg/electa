import { CandidateBars } from "@/components/races/CandidateBars.tsx";
import { RaceStatusChip } from "@/components/races/RaceStatusChip.tsx";
import type { RaceDetail } from "@/lib/races/race-detail.ts";

const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

// One race, in full: status with its caller, share of the expected vote counted, and every
// candidate's share so far.
export const RaceDetailCard = ({ race }: { race: RaceDetail }) => (
  <article aria-label={race.title} className="flex flex-col gap-3">
    <header className="flex flex-col gap-2">
      <h3 className="text-lg font-semibold text-ink">{race.title}</h3>
      <div className="flex flex-wrap items-center gap-2">
        <RaceStatusChip kind={race.statusKind} label={race.statusText} />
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
  </article>
);
