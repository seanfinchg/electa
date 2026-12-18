"use client";

import { useSyncExternalStore } from "react";

import { formatAsOf } from "@/lib/format/as-of.ts";
import type { SourceMeta } from "@/lib/sources/fetch-source.ts";

// Ticks once a minute so "Updated N min ago" stays honest without a reload.
const subscribe = (onTick: () => void) => {
  const timer = setInterval(onTick, 60_000);
  return () => clearInterval(timer);
};
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;

// Names the source (linked) and how fresh the data is. Required next to every sourced value.
export const SourceBadge = ({ source, asOf }: { source: SourceMeta; asOf: string }) => {
  const now = useSyncExternalStore(subscribe, minuteNow, () => undefined);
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
