"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";

import { liveStatus, type LiveFeed, type LiveStatus } from "@/components/ui/live-status.ts";
import { formatAge, formatTimestamp } from "@/lib/format/as-of.ts";

// The page's live light: re-reads the server components on an interval while the tab is visible,
// pulses while a refresh is in flight, and says plainly when the data is stale or a source is
// down. Colour is never the only signal: every state has its own words.

const TICK_MS = 15_000;
// Long enough to see the pulse when a refresh comes back from the cache in a few milliseconds.
const PULSE_MS = 1_500;

const subscribe = (onTick: () => void) => {
  const timer = setInterval(onTick, TICK_MS);
  return () => clearInterval(timer);
};
const tickNow = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

const LIGHT: Readonly<Record<LiveStatus["kind"], string>> = {
  live: "bg-ok",
  stale: "bg-warn",
  partial: "bg-warn",
  down: "bg-bad",
};

const headline = (status: LiveStatus): string => {
  if (status.kind === "partial") {
    return `Live, but ${status.failed.join(" and ")} data is unavailable`;
  }
  const words: Readonly<Record<Exclude<LiveStatus["kind"], "partial">, string>> = {
    live: "Live",
    stale: "No recent changes",
    down: "Results source unavailable",
  };
  return words[status.kind];
};

// "12 min ago · " beside the update time; nothing on the server, which can't know the
// visitor's clock, or once the time alone says enough.
const ageText = (updatedAt: string, now: number | undefined): string => {
  const age = now === undefined ? undefined : formatAge(updatedAt, new Date(now));
  return age === undefined ? "" : `${age} · `;
};

export const LiveRefresh = ({
  feeds,
  everySeconds,
}: {
  feeds: readonly LiveFeed[];
  everySeconds: number;
}) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pulsing, setPulsing] = useState(false);
  const now = useSyncExternalStore(subscribe, tickNow, () => undefined);

  useEffect(() => {
    let pulseTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setPulsing(true);
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => setPulsing(false), PULSE_MS);
      startTransition(() => router.refresh());
    }, everySeconds * 1000);
    return () => {
      clearInterval(timer);
      clearTimeout(pulseTimer);
    };
  }, [router, everySeconds]);

  const status = liveStatus(feeds, now === undefined ? undefined : new Date(now));
  const refreshing = isPending || pulsing;
  const light = LIGHT[status.kind];

  return (
    <div className="flex flex-col gap-1 rounded-card border border-line bg-surface px-4 py-3 shadow-card sm:flex-row sm:items-center sm:gap-4">
      <output className="flex items-center gap-3">
        <span className="relative flex size-3 shrink-0" aria-hidden="true">
          {refreshing && (
            <span
              className={`absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:animate-none ${light}`}
            />
          )}
          <span className={`relative inline-flex size-3 rounded-full ${light}`} />
        </span>
        <span className="font-semibold text-ink">{headline(status)}</span>
      </output>
      {status.kind === "down" ? (
        <p className="text-sm text-muted">
          Electa keeps trying every minute and shows the results again as soon as they&apos;re back.
        </p>
      ) : (
        <p className="flex flex-wrap items-baseline gap-x-2 text-ink">
          <span className="text-lg font-semibold tabular-nums">
            Updated <time dateTime={status.updatedAt}>{formatTimestamp(status.updatedAt)}</time>
          </span>
          <span className="text-sm text-muted">
            {ageText(status.updatedAt, now)}
            {refreshing ? "Checking for new results…" : `Checks every ${everySeconds} seconds`}
          </span>
        </p>
      )}
    </div>
  );
};
