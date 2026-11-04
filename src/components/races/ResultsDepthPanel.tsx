import { formatLeadSize } from "@/lib/format/lead.ts";
import { COUNTED_METHOD, REMAINING_METHOD, type ResultsDepth } from "@/lib/races/results-depth.ts";

const count = new Intl.NumberFormat("en-US");
const share = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

const remainingText = (depth: ResultsDepth): { value: string; note: string } => {
  const { remaining } = depth;
  if (remaining.kind === "estimated") {
    return {
      value: `About ${count.format(remaining.remaining)}`,
      note: `Of about ${count.format(remaining.expectedTotal)} expected in all. Worked out by Electa.`,
    };
  }
  if (remaining.kind === "none-expected") {
    return {
      value: "None expected",
      note: "The source estimates all the expected vote is counted.",
    };
  }
  return { value: "Not available", note: "Needs votes counted and the source's estimate." };
};

const Stat = ({ label, value, note }: { label: string; value: string; note: string }) => (
  <div className="flex flex-col gap-1 rounded-card border border-line bg-surface p-4">
    <dt className="text-sm text-muted">{label}</dt>
    <dd className="text-2xl font-semibold tabular-nums text-ink">{value}</dd>
    <dd className="text-xs text-muted">{note}</dd>
  </div>
);

// The count at a glance: votes counted, how much of the expected vote that is, what's left, and
// the lead. Missing figures say so; the two derived ones say how they're worked out.
export const ResultsDepthPanel = ({ depth, source }: { depth: ResultsDepth; source: string }) => {
  const remaining = remainingText(depth);
  const { lead } = depth;
  return (
    <section aria-labelledby="count-heading" className="flex flex-col gap-3">
      <h2 id="count-heading" className="text-xl font-semibold text-ink">
        The count so far
      </h2>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Votes counted"
          value={depth.counted === undefined ? "Not reported" : count.format(depth.counted)}
          note="All candidates, as reported."
        />
        <Stat
          label="Expected vote counted"
          value={
            depth.percentExpected === undefined
              ? "Not reported"
              : `${share.format(depth.percentExpected)}%`
          }
          note={`${source}'s estimate.`}
        />
        <Stat label="Votes remaining" value={remaining.value} note={remaining.note} />
        <Stat
          label="Lead"
          value={lead === undefined ? "No votes yet" : formatLeadSize(lead.points, lead.votes)}
          note={
            lead === undefined
              ? "Shown once votes are counted."
              : `${lead.leader.name} over ${lead.runnerUp.name}.`
          }
        />
      </dl>
      <details className="text-sm text-muted">
        <summary className="cursor-pointer py-2 text-ink">How these numbers are worked out</summary>
        <ul className="flex list-disc flex-col gap-1 ps-5">
          <li>Votes counted: {COUNTED_METHOD}</li>
          <li>
            Expected vote counted: {source}&apos;s own estimate of the share of the vote counted so
            far.
          </li>
          <li>Votes remaining: {REMAINING_METHOD}</li>
          <li>
            Lead: the difference between the top two candidates by votes, in votes and in percentage
            points of the source&apos;s shares.
          </li>
        </ul>
      </details>
    </section>
  );
};
