import type { Metadata } from "next";

import { ELECTION_YEARS } from "@/app/elections/[year]/year-view.ts";
import { LinkCard } from "@/components/ui/LinkCard.tsx";

export const metadata: Metadata = {
  title: "Elections by year",
  alternates: { canonical: "/elections" },
};

const SUMMARY: Readonly<Record<(typeof ELECTION_YEARS)[number], string>> = {
  2026: "The midterms: live results, calls, polls and shifts.",
  2027: "Governor races in Kentucky, Louisiana and Mississippi, and specials.",
  2028: "President, 35 Senate seats, every House seat and 11 governors.",
};

const ElectionsPage = () => (
  <div className="flex max-w-4xl flex-col gap-6">
    <header className="flex flex-col gap-3">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Elections by year</h1>
      <p className="text-muted">
        What&apos;s on the ballot each year, with dates from official sources. Candidates appear
        once states publish their official lists.
      </p>
    </header>
    <div className="grid gap-4 sm:grid-cols-3">
      {ELECTION_YEARS.map((year) => (
        <LinkCard key={year} href={`/elections/${year}`}>
          <h2 className="font-serif text-2xl font-semibold text-ink tabular-nums">{year}</h2>
          <p className="mt-1 text-muted">{SUMMARY[year]}</p>
        </LinkCard>
      ))}
    </div>
  </div>
);

export default ElectionsPage;
