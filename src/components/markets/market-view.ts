import type { MarketOutcome } from "@/lib/markets/types.ts";

// How a market card shows its outcomes: the adapter's order (price, highest first), at most
// MAX_SHOWN of them, and none under MIN_PRICE. Both limits are stated on the card.
export const MAX_SHOWN = 8;
const MIN_PRICE = 0.01;

export type OutcomeSplit = { shown: readonly MarketOutcome[]; notShown: number };

export const splitOutcomes = (outcomes: readonly MarketOutcome[]): OutcomeSplit => {
  const shown = outcomes.filter((outcome) => outcome.price >= MIN_PRICE).slice(0, MAX_SHOWN);
  return { shown, notShown: outcomes.length - shown.length };
};

const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

// A yes price of 0.885 (88.5 cents on the dollar) reads "88.5%".
export const formatPrice = (price: number): string => `${percent.format(price * 100)}%`;

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatVolume = (volume: number | null): string =>
  volume === null ? "Volume not given" : `${dollars.format(volume)} traded`;

export const notShownNote = (notShown: number): string | undefined =>
  notShown === 0
    ? undefined
    : `${notShown} more ${notShown === 1 ? "outcome" : "outcomes"} not shown (priced under 1% or beyond the top ${MAX_SHOWN}).`;
