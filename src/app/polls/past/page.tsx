import type { Metadata } from "next";
import Link from "next/link";

import { PastPollsCredit, PastPollsUnavailable } from "@/components/polls/PastPollsCredit.tsx";
import { pastPolls } from "@/lib/past-polls/load.ts";
import { cycles, pastPollsHref } from "@/lib/past-polls/view.ts";

export const metadata: Metadata = {
  title: "Past polls",
  alternates: { canonical: "/polls/past" },
};

// Every past election cycle with polls in the weeks before Election Day (E-44).
const PastPollsPage = async () => {
  const polls = await pastPolls();
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-ink">Past polls</h1>
        <p className="max-w-3xl text-muted">
          Polls of past general elections for president, Senate, governor and House, from the weeks
          before each Election Day, beside the result. Newest cycle first.
        </p>
        <PastPollsCredit />
      </header>
      {polls.ok ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cycles(polls.races).map(({ cycle, races, polls: count }) => (
            <li key={cycle}>
              <Link
                href={pastPollsHref(cycle)}
                className="flex min-h-11 flex-col rounded-card border border-line bg-surface p-4 hover:border-accent"
              >
                <span className="text-xl font-semibold text-ink">{cycle}</span>
                <span className="text-sm text-muted">
                  {races} {races === 1 ? "race" : "races"}, {count}{" "}
                  {count === 1 ? "poll question" : "poll questions"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <PastPollsUnavailable reason={polls.reason} />
      )}
    </div>
  );
};

export default PastPollsPage;
