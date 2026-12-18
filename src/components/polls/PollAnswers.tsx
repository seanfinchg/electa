import { formatShare } from "@/lib/polls/format.ts";
import type { PollAnswer } from "@/lib/polls/types.ts";

// One poll's result: every choice with its share, highest first (the order the adapter gives).
// Plain text, no party colours: the poll source doesn't say which party each name belongs to.
export const PollAnswers = ({ answers }: { answers: readonly PollAnswer[] }) => (
  <ul aria-label="Result" className="flex flex-wrap gap-x-4 gap-y-1">
    {answers.map((answer) => (
      <li key={answer.choice} className="text-ink">
        {answer.choice}{" "}
        <span className="font-semibold tabular-nums">{formatShare(answer.percent)}</span>
      </li>
    ))}
  </ul>
);
