import { ShareBar } from "@/components/ui/ShareBar.tsx";
import type { DetailCandidate } from "@/lib/races/race-detail.ts";

const votes = new Intl.NumberFormat("en-US");
const share = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

// Candidates with their share of the vote counted so far, as labelled bars. Shows at most
// `limit` candidates, in the order given (most votes first).
export const CandidateBars = ({
  candidates,
  limit = 4,
}: {
  candidates: readonly DetailCandidate[];
  limit?: number;
}) => (
  <ul className="flex flex-col gap-3">
    {candidates.slice(0, limit).map((candidate) => (
      <li key={candidate.name}>
        <ShareBar
          label={
            <>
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
            </>
          }
          value={candidate.percent === undefined ? "–" : `${share.format(candidate.percent)}%`}
          percent={candidate.percent}
          tone={candidate.party}
          note={
            candidate.votes === undefined ? undefined : (
              <span className="text-xs text-muted tabular-nums">
                {votes.format(candidate.votes)} votes
              </span>
            )
          }
        />
      </li>
    ))}
  </ul>
);
