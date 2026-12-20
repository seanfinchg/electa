import type { Metadata } from "next";

import { SOURCES } from "@/lib/sources/registry.ts";

export const metadata: Metadata = { title: "Sources", alternates: { canonical: "/sources" } };

// Mirrors docs/DATA-SOURCES.md for visitors: every source Electa reads, and how it's credited.
const SourcesPage = () => (
  <div className="flex max-w-3xl flex-col gap-6">
    <header className="flex flex-col gap-2">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Sources</h1>
      <p className="text-muted">
        Electa owns no election data. Everything you see comes from the sources below, and each page
        names the source and the time it was last updated.
      </p>
    </header>
    {SOURCES.length === 0 ? (
      <p className="rounded-card border border-line bg-surface p-5 text-muted">
        No sources are connected yet.
      </p>
    ) : (
      <ul className="flex flex-col gap-3">
        {SOURCES.map((source) => (
          <li key={source.id} className="rounded-card border border-line bg-surface p-5">
            <a
              href={source.url}
              className="font-semibold text-accent underline underline-offset-2"
              rel="noopener noreferrer"
            >
              {source.name}
            </a>
            <p className="mt-1 text-muted">{source.provides}</p>
            <p className="mt-1 text-sm text-muted">{source.attribution}</p>
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default SourcesPage;
