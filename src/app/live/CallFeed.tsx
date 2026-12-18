"use client";

import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import { useState } from "react";

import {
  callsSignature,
  feedEntries,
  recordSightings,
  type CallItem,
  type Sightings,
} from "@/app/live/call-feed.ts";
import { formatTimestamp } from "@/lib/format/as-of.ts";
import type { Party } from "@/lib/races/types.ts";

const SWATCH: Readonly<Record<Party, string>> = {
  democratic: "bg-dem",
  republican: "bg-rep",
  independent: "bg-ind",
  other: "bg-ind",
};

const FIRST_SHOWN = 12;

// Race calls, newest first while the page is open. Each refresh brings new props; calls the page
// hasn't seen before are recorded with the data time they arrived in.
export const CallFeed = ({ calls }: { calls: readonly CallItem[] }) => {
  const signature = callsSignature(calls);
  const [tracked, setTracked] = useState<{ signature: string; sightings: Sightings }>(() => ({
    signature,
    sightings: recordSightings(undefined, calls),
  }));
  const [showAll, setShowAll] = useState(false);
  // Updating state while rendering when the props change, as React recommends over an effect.
  if (tracked.signature !== signature) {
    setTracked({ signature, sightings: recordSightings(tracked.sightings, calls) });
  }

  const entries = feedEntries(calls, tracked.sightings);
  const shown = showAll ? entries : entries.slice(0, FIRST_SHOWN);
  const fresh = entries.filter((entry) => entry.sighting.isNew).length;

  if (entries.length === 0) {
    return <p className="text-muted">No races have been called yet.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted" aria-live="polite">
        {entries.length} races called
        {fresh > 0 ? `, ${fresh} since you opened this page` : ""}
      </p>
      <ol className="flex flex-col divide-y divide-line">
        {shown.map((entry) => (
          <li key={`${entry.id}:${entry.winner}`} className="flex gap-3 py-3">
            <span
              aria-hidden="true"
              className={`mt-1.5 size-3 shrink-0 rounded-full ${SWATCH[entry.party]}`}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="flex flex-wrap items-center gap-2">
                <a
                  href={entry.href}
                  className="font-medium text-ink underline-offset-2 hover:underline"
                >
                  {entry.title}
                </a>
                {entry.sighting.isNew && (
                  <Chip size="small" label="New" className="bg-accent text-accent-ink" />
                )}
              </p>
              <p className="text-sm text-ink">
                {entry.winner} ({entry.partyLabel})
              </p>
              <p className="text-xs text-muted">
                {entry.office} · Called by {entry.caller} ·{" "}
                {entry.sighting.isNew
                  ? `first in the ${formatTimestamp(entry.sighting.asOf)} update`
                  : `already called as of ${formatTimestamp(entry.sighting.asOf)}`}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {entries.length > shown.length && (
        <Button variant="outlined" className="self-start" onClick={() => setShowAll(true)}>
          Show all {entries.length} calls
        </Button>
      )}
    </div>
  );
};
