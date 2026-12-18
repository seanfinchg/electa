import "server-only";

import { cacheLife } from "next/cache";

import { MARKET_CONTESTS, type MarketContest } from "@/lib/markets/contests.ts";
import type { Market } from "@/lib/markets/types.ts";
import { marketsHidden } from "@/lib/markets/visibility.ts";
import type { SourceResult } from "@/lib/sources/fetch-source.ts";
import { polymarketMarket } from "@/lib/sources/polymarket/markets.ts";

export type ContestMarkets =
  | { kind: "hidden"; contest: MarketContest }
  // One entry per source that has a market for the contest, in a fixed source order.
  | { kind: "shown"; contest: MarketContest; markets: readonly SourceResult<Market>[] };

// Every contest with its markets, or "hidden" from its voting day on (D-35).
export const contestMarkets = async (): Promise<readonly ContestMarkets[]> => {
  "use cache";
  // Same cadence as the source fetches; also how often the voting-day rule is re-checked.
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  const now = new Date();
  return Promise.all(
    MARKET_CONTESTS.map(async (contest): Promise<ContestMarkets> => {
      if (marketsHidden(contest, now)) return { kind: "hidden", contest };
      const polymarket = await polymarketMarket(contest.id);
      return {
        kind: "shown",
        contest,
        markets: polymarket === undefined ? [] : [polymarket],
      };
    }),
  );
};
