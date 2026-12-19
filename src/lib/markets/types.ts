import type { MarketContestId } from "@/lib/markets/contests.ts";
import type { Party } from "@/lib/races/types.ts";
import type { SourceMeta } from "@/lib/sources/fetch-source.ts";

// Electa's own prediction-market vocabulary. Adapters map each market source into these types;
// components never see a source's raw shape. Prices are traders' bets, not polls or forecasts.

export type MarketOutcome = {
  // As the market words it: a candidate or a party.
  label: string;
  // Only where the adapter's reviewed table names it; never inferred from a name.
  party: Party | null;
  // The price of "yes" on this outcome, 0–1, as the market itself displays it.
  price: number;
  // Traded volume in US dollars, when the source gives it.
  volume: number | null;
  // The source's id for this outcome's price history, when it has one.
  historyId: string | null;
};

export type Market = {
  contest: MarketContestId;
  source: SourceMeta;
  // The market's own title.
  title: string;
  url: string;
  // When the source last updated the market, if it says.
  updatedAt: string | null;
  volume: number | null;
  // Highest price first, ties by label.
  outcomes: readonly MarketOutcome[];
};

// One outcome's price over time, oldest first, as the source reports it.
export type MarketPriceSeries = {
  label: string;
  party: Party | null;
  points: readonly { at: string; price: number }[];
};
