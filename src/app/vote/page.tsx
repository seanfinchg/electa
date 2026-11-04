import type { Metadata } from "next";
import Link from "next/link";

import { AuthorityNote } from "@/app/vote/AuthorityNote.tsx";
import { voteStates } from "@/lib/vote/vote-info.ts";

export const metadata: Metadata = { title: "How to vote" };

const VotePage = () => (
  <div className="flex max-w-4xl flex-col gap-6">
    <header className="flex flex-col gap-3">
      <h1 className="text-3xl font-bold tracking-tight text-ink">How to vote</h1>
      <p className="text-muted">
        Pick your state for links to its official election office, voter registration, registration
        check, mail ballot and early voting information, polling place lookup and ID rules.
      </p>
    </header>
    <AuthorityNote />
    <nav aria-label="States">
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {voteStates().map((state) => (
          <li key={state.postal}>
            <Link
              href={`/vote/${state.postal.toLowerCase()}`}
              className="flex min-h-11 items-center justify-between rounded-card border border-line bg-surface px-4 py-2 text-ink hover:bg-surface-2"
            >
              <span>{state.name}</span>
              <span className="text-sm text-muted">{state.postal}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  </div>
);

export default VotePage;
