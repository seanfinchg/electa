import type { Metadata } from "next";
import Link from "next/link";

import { ElectionStatus } from "@/app/ElectionStatus.tsx";
import { LinkCard } from "@/components/ui/LinkCard.tsx";
import { ELECTIONS } from "@/lib/elections.ts";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Home cards appear as their sections ship; each links to a page that exists.
const SECTIONS = [
  {
    href: "/live",
    title: "Election night dashboard",
    body: "Control of the Senate, House and governors, race calls as they come in, and the closest races.",
  },
  {
    href: "/map/senate",
    title: "Live results map",
    body: "Senate results by state as they come in, with every called race and who called it.",
  },
  {
    href: "/elections/2028",
    title: "2027 and 2028 elections",
    body: "Every race on the ballot in 2027 and 2028, from the presidency to each House seat, with dates from official sources.",
  },
  {
    href: "/vote",
    title: "How to vote",
    body: "Pick your state for official links to register, check your registration, vote by mail and find your polling place.",
  },
  {
    href: "/polls/senate",
    title: "Polls",
    body: "The latest polls for each Senate, governor and House race, credited to each pollster, and how they changed over time.",
  },
  {
    href: "/markets",
    title: "Prediction markets",
    body: "What traders are paying on the 2027 and 2028 elections, labelled as markets, not polls, with each market credited.",
  },
  {
    href: "/states",
    title: "States",
    body: "Each state's Senate seats, governor and House delegation, with every past result and how to vote there.",
  },
  {
    href: "/shifts/senate",
    title: "How races shifted",
    body: "How each Senate, governor and House seat moved since its last election, back to 1982, with the method on the page.",
  },
  {
    href: "/president",
    title: "Presidential results",
    body: "Every presidential election since 1976, state by state: the popular vote, margins and a map.",
  },
  {
    href: "/sources",
    title: "Where the data comes from",
    body: "Every number on Electa comes from a public source, credited where it appears.",
  },
] as const;

const HomePage = () => {
  const election = ELECTIONS["2026-general"];
  return (
    <div className="flex flex-col gap-10 md:gap-14">
      <section
        aria-labelledby="hero"
        className="flex flex-col gap-5 border-b border-line pb-10 md:pt-4 md:pb-14"
      >
        <ElectionStatus election={election} />
        <h1
          id="hero"
          className="max-w-3xl text-4xl leading-tight font-semibold text-ink md:text-6xl"
        >
          US elections, in one place
        </h1>
        <p className="max-w-2xl text-lg text-muted md:text-xl">
          Results, called races, maps, polls and how to vote, gathered from public sources and
          credited to each one.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/live"
            className="flex min-h-11 items-center gap-2 rounded-control bg-accent px-5 py-2 font-semibold text-accent-ink shadow-card transition-colors hover:bg-accent/90 motion-reduce:transition-none"
          >
            See live results
          </Link>
          <Link
            href="/map/senate"
            className="flex min-h-11 items-center rounded-control border border-line-strong bg-surface px-5 py-2 font-semibold text-ink transition-colors hover:border-ink motion-reduce:transition-none"
          >
            Open the results map
          </Link>
        </div>
      </section>

      <section aria-labelledby="sections-heading" className="flex flex-col gap-4">
        <h2 id="sections-heading" className="kicker text-muted">
          Explore
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map((section, index) => (
            <LinkCard key={section.href} href={section.href}>
              <p aria-hidden="true" className="kicker text-accent tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 font-serif text-xl font-semibold text-ink">{section.title}</h3>
              <p className="mt-1 text-muted">{section.body}</p>
            </LinkCard>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
