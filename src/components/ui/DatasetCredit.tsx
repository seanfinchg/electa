import type { DatasetSource } from "@/lib/history/schema.ts";

const released = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

// Credits a published dataset in place of an "updated" time: past results are fixed at the
// version Electa built from, so the version and its release date are the "as of".
export const DatasetCredit = ({ sources }: { sources: readonly DatasetSource[] }) => (
  <ul className="flex flex-col gap-1 text-sm text-muted">
    {sources.map((source) => (
      <li key={source.id}>
        Source:{" "}
        <a
          href={source.url}
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2"
        >
          {source.publisher}
        </a>
        , {source.title}, version {source.version} (released{" "}
        <time dateTime={source.released}>
          {released.format(new Date(`${source.released}T00:00:00Z`))}
        </time>
        ), {source.licence}
      </li>
    ))}
  </ul>
);
