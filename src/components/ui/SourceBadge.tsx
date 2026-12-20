"use client";

import { useSyncExternalStore } from "react";

import { formatAsOf, formatTimestamp } from "@/lib/format/as-of.ts";
import type { SourceMeta } from "@/lib/sources/fetch-source.ts";
import { UNAVAILABLE_WHY } from "@/lib/sources/unavailable-reasons.ts";

// Ticks once a minute so "Updated N min ago" stays honest without a reload.
const subscribe = (onTick: () => void) => {
  const timer = setInterval(onTick, 60_000);
  return () => clearInterval(timer);
};
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;

// Names the source (linked) and how fresh the data is. Required next to every sourced value.
// When the live read failed and this is Electa's last good copy, it says so and gives the
// copy's date, so old data never passes for current.
export const SourceBadge = ({ source, asOf }: { source: SourceMeta; asOf: string }) => {
  const now = useSyncExternalStore(subscribe, minuteNow, () => undefined);
  if (source.savedCopy !== undefined) {
    return (
      <p className="text-sm text-muted">
        <span className="font-medium text-ink">Saved copy:</span>{" "}
        <a
          href={source.url}
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2"
        >
          {source.name}
        </a>{" "}
        {UNAVAILABLE_WHY[source.savedCopy.reason]}, so this is the last data Electa had, as of{" "}
        <time dateTime={asOf}>{formatTimestamp(asOf)}</time>.
      </p>
    );
  }
  return (
    <p className="text-sm text-muted">
      Source:{" "}
      <a
        href={source.url}
        rel="noopener noreferrer"
        className="text-accent underline underline-offset-2"
      >
        {source.name}
      </a>
      {" · "}
      <time dateTime={asOf}>
        {now === undefined ? "Updated recently" : formatAsOf(asOf, new Date(now))}
      </time>
    </p>
  );
};
