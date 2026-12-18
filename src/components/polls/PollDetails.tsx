import { pollFacts } from "@/components/polls/poll-facts.ts";
import type { Poll } from "@/lib/polls/types.ts";

// Who ran a poll, when, of whom, and who paid: the details the neutrality rules ask for, as a
// short line of facts. Missing details say so instead of being left blank.
export const PollDetails = ({ poll }: { poll: Poll }) => (
  <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
    {pollFacts(poll).map((fact) => (
      <div key={fact.term} className="flex gap-1">
        <dt>{fact.term}:</dt>
        <dd className="text-ink">{fact.value}</dd>
      </div>
    ))}
  </dl>
);
