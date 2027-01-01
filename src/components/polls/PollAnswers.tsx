import { formatShare } from "@/lib/polls/format.ts";
import type { PollAnswer } from "@/lib/polls/types.ts";

// One poll's result: every choice with its share, highest first (the order the adapter gives).
// Plain text, no party colours: the poll source doesn't say which party each name belongs to,
// and each card says so rather than leave the gap unexplained or guess.
export const PollAnswers = ({ answers }: { answers: readonly PollAnswer[] }) => (
  <div className="flex flex-col gap-1">
    <ul aria-label="Result" className="flex flex-wrap gap-x-4 gap-y-1">
      {answers.map((answer) => (
        <li key={answer.choice} className="text-ink">
          {answer.choice}{" "}
          <span className="font-semibold tabular-nums">{formatShare(answer.percent)}</span>
        </li>
      ))}
    </ul>
    <p className="text-xs text-muted">Party not given by the poll source.</p>
  </div>
);
