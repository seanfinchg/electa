import type { PastResult } from "@/lib/history/seat.ts";
import type { DelegationCount } from "@/lib/history/state-summary.ts";
import type { Party } from "@/lib/races/types.ts";

// Text for the state page's seat cards and House table.

const PARTY_ADJECTIVE: Readonly<Record<Party, string>> = {
  democratic: "Democratic",
  republican: "Republican",
  independent: "independent",
  other: "other party",
};

const points = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export type SeatLine = { winner: string; lead: string };

// Who won the seat's latest election and by how much.
export const seatLine = (result: PastResult): SeatLine => {
  const { outcome } = result;
  if (outcome.kind === "runoff-not-included")
    return { winner: "Went to a runoff not in the data", lead: "–" };
  if (outcome.kind === "no-winner") return { winner: "No winner recorded", lead: "–" };
  const winner = `${outcome.winner.name} (${outcome.winner.partyLabel})`;
  if (outcome.kind === "unopposed") return { winner, lead: "Unopposed" };
  if (outcome.kind === "primary-not-included") return { winner, lead: "Won in the primary" };
  return {
    winner,
    lead:
      outcome.marginPoints === undefined
        ? "Votes not reported"
        : `${points.format(outcome.marginPoints)} points`,
  };
};

// "10 Republican, 4 Democratic" (most seats first, as stateSummary orders them).
export const delegationText = (delegation: readonly DelegationCount[]): string =>
  delegation.map((count) => `${count.seats} ${PARTY_ADJECTIVE[count.party]}`).join(", ");
