import Link from "next/link";

import { ElectionStatus } from "@/app/ElectionStatus.tsx";
import { LinkCard } from "@/components/ui/LinkCard.tsx";
import { ELECTIONS } from "@/lib/elections.ts";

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
    href: "/polls/senate",
    title: "Polls",
    body: "The latest polls for each Senate, governor and House race, credited to each pollster, and how they changed over time.",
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
    <div className="flex flex-col gap-8">
      <section aria-labelledby="hero" className="flex flex-col gap-3 pt-4">
        <ElectionStatus election={election} />
        <h1 id="hero" className="text-3xl font-bold tracking-tight text-ink md:text-4xl">
          US elections, in one place
        </h1>
        <p className="max-w-2xl text-lg text-muted">
          Results, called races, maps, polls and how to vote, gathered from public sources and
          credited to each one.
        </p>
        <Link
          href="/live"
          className="flex min-h-11 w-fit items-center gap-2 rounded-card bg-accent px-5 py-2 font-semibold text-accent-ink"
        >
          See live results
        </Link>
      </section>

      <section aria-label="Sections" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((section) => (
          <LinkCard key={section.href} href={section.href}>
            <h2 className="text-lg font-semibold text-ink">{section.title}</h2>
            <p className="mt-1 text-muted">{section.body}</p>
          </LinkCard>
        ))}
      </section>
    </div>
  );
};

export default HomePage;
