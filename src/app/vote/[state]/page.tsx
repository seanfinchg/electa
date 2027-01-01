import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthorityNote } from "@/app/vote/AuthorityNote.tsx";
import { PollingLookup } from "@/app/vote/[state]/PollingLookup.tsx";
import { relatedToolsFor } from "@/lib/vote/civicduty.ts";
import {
  linkCheckFor,
  stateFromSlug,
  stateLinks,
  voteStates,
  voteTopics,
} from "@/lib/vote/vote-info.ts";

type Params = { state: string };

export const generateStaticParams = () =>
  voteStates().map((state) => ({ state: state.postal.toLowerCase() }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { state } = await params;
  const info = stateFromSlug(state);
  return info === undefined
    ? {}
    : {
        title: `How to vote in ${info.name}`,
        alternates: { canonical: `/vote/${info.postal.toLowerCase()}` },
      };
};

const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  year: "numeric",
  month: "long",
  day: "numeric",
});
const formatDay = (ymd: string): string => dayFormat.format(new Date(`${ymd}T00:00:00Z`));

const VoteStatePage = async ({ params }: { params: Promise<Params> }) => {
  const { state: slug } = await params;
  const state = stateFromSlug(slug);
  const links = state === undefined ? undefined : stateLinks(state.postal);
  if (state === undefined || links === undefined) notFound();

  const topics = voteTopics(state, links);
  const linkCheck = linkCheckFor(links);
  const unconfirmedCount = linkCheck.unconfirmed.size;
  const relatedTools = relatedToolsFor(state.postal);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link href="/vote" className="w-fit text-accent underline underline-offset-2">
          All states
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-ink">How to vote in {state.name}</h1>
        <p className="text-sm text-muted">
          {unconfirmedCount === 0
            ? `Links checked against ${state.name}'s official sites on ${formatDay(linkCheck.checkedOn)}.`
            : `Links checked on ${formatDay(linkCheck.checkedOn)}. ${unconfirmedCount === 1 ? "One link" : `${unconfirmedCount} links`} couldn't be confirmed (some state sites block automated checks) and ${unconfirmedCount === 1 ? "is" : "are"} marked below.`}{" "}
          Sources: the state&apos;s own election pages, USA.gov and the National Association of
          Secretaries of State.
        </p>
      </header>
      <AuthorityNote />

      <ul className="flex flex-col gap-3">
        {topics.map((topic) => (
          <li key={topic.id} className="rounded-card border border-line bg-surface p-4">
            <h2 className="text-lg font-semibold text-ink">{topic.title}</h2>
            <p className="text-sm text-muted">{topic.summary}</p>
            <ul className="mt-2 flex flex-col">
              {topic.links.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    rel="noopener noreferrer"
                    className="flex min-h-11 flex-col justify-center text-accent underline underline-offset-2"
                  >
                    {link.label}
                    <span className="text-sm text-muted no-underline">
                      Official source: {link.official}
                    </span>
                    {linkCheck.unconfirmed.has(link.url) && (
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted no-underline">
                        <span className="kicker rounded-control border border-warn px-1.5 text-warn">
                          Unconfirmed
                        </span>
                        Not confirmed by the check on {formatDay(linkCheck.checkedOn)}
                      </span>
                    )}
                  </a>
                  {link.note !== undefined && <p className="text-sm text-muted">{link.note}</p>}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <section aria-labelledby="deadlines-heading" className="flex flex-col gap-2">
        <h2 id="deadlines-heading" className="text-xl font-semibold text-ink">
          Deadlines
        </h2>
        {links.deadlines.length === 0 ? (
          <p className="rounded-card border border-line bg-surface p-4 text-muted">
            See the official site for registration and mail ballot deadlines. Electa lists a
            deadline only when an official source gives it, with that source and the date we read
            it.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {links.deadlines.map((deadline) => (
              <li
                key={`${deadline.kind}-${deadline.election}`}
                className="rounded-card border border-line bg-surface p-4"
              >
                <p className="font-semibold text-ink">
                  {deadline.election}: {deadline.text}
                </p>
                <p className="text-sm text-muted">
                  Source:{" "}
                  <a
                    href={deadline.sourceUrl}
                    rel="noopener noreferrer"
                    className="text-accent underline underline-offset-2"
                  >
                    {deadline.sourceName}
                  </a>
                  {" · "}as of {formatDay(deadline.asOf)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Suspense fallback={<p className="text-muted">Loading the polling place lookup…</p>}>
        <PollingLookup />
      </Suspense>

      {relatedTools.length > 0 && (
        <section aria-labelledby="related-heading" className="flex flex-col gap-2">
          <h2 id="related-heading" className="text-xl font-semibold text-ink">
            Related tools
          </h2>
          <p className="text-sm text-muted">
            Independent sites, not official election sources. Electa doesn&apos;t run them.
          </p>
          <ul className="flex flex-col gap-2">
            {relatedTools.map((tool) => (
              <li key={tool.url} className="rounded-card border border-line bg-surface p-4">
                <a
                  href={tool.url}
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center font-semibold text-accent underline underline-offset-2"
                >
                  {tool.name}
                </a>
                <p className="text-sm text-muted">{tool.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default VoteStatePage;
