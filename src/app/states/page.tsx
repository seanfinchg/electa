import type { Metadata } from "next";

import { StateLinkGrid } from "@/components/ui/StateLinkGrid.tsx";
import { voteStates } from "@/lib/vote/vote-info.ts";

export const metadata: Metadata = { title: "States", alternates: { canonical: "/states" } };

const StatesPage = () => (
  <div className="flex max-w-4xl flex-col gap-6">
    <header className="flex flex-col gap-3">
      <h1 className="text-3xl font-bold tracking-tight text-ink">States</h1>
      <p className="text-muted">
        Pick a state for its Senate seats, governorship and House delegation as of the last election
        in the data, every past result, and official voting information.
      </p>
    </header>
    <StateLinkGrid label="States" states={voteStates()} basePath="/states" />
  </div>
);

export default StatesPage;
