import type { DetailCandidate } from "@/lib/races/race-detail.ts";
import type { Party } from "@/lib/races/types.ts";

const FILL: Readonly<Record<Party, string>> = {
  democratic: "fill-dem",
  republican: "fill-rep",
  independent: "fill-ind",
  other: "fill-ind",
};

const votes = new Intl.NumberFormat("en-US");
const share = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

// Candidates with their share of the vote counted so far, as labelled bars (SVG widths, so no
// inline styles). Shows at most `limit` candidates, in the order given (most votes first).
export const CandidateBars = ({
  candidates,
  limit = 4,
}: {
  candidates: readonly DetailCandidate[];
  limit?: number;
}) => (
  <ul className="flex flex-col gap-3">
    {candidates.slice(0, limit).map((candidate) => (
      <li key={candidate.name} className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium text-ink">
            {candidate.winner && (
              <span aria-label="Winner" className="me-1">
                ✓
              </span>
            )}
            {candidate.name}
            <span className="font-normal text-muted">
              {" "}
              · {candidate.partyLabel}
              {candidate.incumbent ? " · incumbent" : ""}
            </span>
          </span>
          <span className="shrink-0 tabular-nums text-ink">
            {candidate.percent === undefined ? "–" : `${share.format(candidate.percent)}%`}
          </span>
        </div>
        <svg
          viewBox="0 0 100 6"
          preserveAspectRatio="none"
          className="h-2 w-full"
          aria-hidden="true"
        >
          <rect width="100" height="6" rx="3" className="fill-surface-2" />
          <rect
            width={candidate.percent ?? 0}
            height="6"
            rx="3"
            className={FILL[candidate.party]}
          />
        </svg>
        {candidate.votes !== undefined && (
          <span className="text-xs text-muted tabular-nums">
            {votes.format(candidate.votes)} votes
          </span>
        )}
      </li>
    ))}
  </ul>
);
