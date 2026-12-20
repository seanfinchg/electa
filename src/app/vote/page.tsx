import type { Metadata } from "next";

import { AuthorityNote } from "@/app/vote/AuthorityNote.tsx";
import { StateLinkGrid } from "@/components/ui/StateLinkGrid.tsx";
import { voteStates } from "@/lib/vote/vote-info.ts";

export const metadata: Metadata = { title: "How to vote", alternates: { canonical: "/vote" } };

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
    <StateLinkGrid label="States" states={voteStates()} basePath="/vote" />
  </div>
);

export default VotePage;
