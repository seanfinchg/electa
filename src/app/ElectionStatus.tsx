"use client";

import Chip from "@mui/material/Chip";
import { useSyncExternalStore } from "react";

import { statusLabel } from "@/app/election-status.ts";
import { daysUntil, type Election } from "@/lib/elections.ts";

// The day count comes from the visitor's clock, so the server renders just the election name
// (keeping the page static) and the browser fills in the count after hydration.
const subscribe = () => () => {};

export const ElectionStatus = ({ election }: { election: Election }) => {
  const days = useSyncExternalStore(
    subscribe,
    () => daysUntil(election, new Date()),
    () => undefined,
  );

  return (
    <Chip
      label={statusLabel(election, days)}
      variant="outlined"
      className="w-fit border-line bg-surface font-semibold text-ink"
    />
  );
};
