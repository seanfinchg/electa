import "server-only";

import { cacheLife } from "next/cache";

import { env } from "@/env.ts";
import { logger } from "@/lib/logger.ts";
import type { Market, MarketPriceSeries } from "@/lib/markets/types.ts";
import { fetchSource, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { mapPriceHistory } from "@/lib/sources/polymarket/map.ts";
import { PolymarketPriceHistorySchema } from "@/lib/sources/polymarket/schema.ts";
import { POLYMARKET } from "@/lib/sources/polymarket/source.ts";

// How many outcomes a chart follows: the two highest-priced now, like the poll charts' matchup.
const CHARTED = 2;

const outcomeHistory = async (historyId: string) => {
  "use cache";
  // Daily buckets: refreshing hourly is plenty, far under the 200 requests per 10 s limit.
  cacheLife({ stale: 300, revalidate: 3600, expire: 86_400 });
  return fetchSource({
    source: POLYMARKET,
    url: `https://data-api.polymarket.com/v2/prices-history?token_id=${encodeURIComponent(historyId)}&interval=max&bucket_seconds=86400`,
    schema: PolymarketPriceHistorySchema,
    userAgent: env.ELECTA_USER_AGENT,
  });
};

// Daily price history for a market's two highest-priced outcomes. One failed series fails the
// chart, so it never shows one outcome without the other.
export const polymarketPriceSeries = async (
  market: Market,
): Promise<SourceResult<readonly MarketPriceSeries[]>> => {
  const series: MarketPriceSeries[] = [];
  let asOf = new Date(0).toISOString();
  for (const outcome of market.outcomes.slice(0, CHARTED)) {
    if (outcome.historyId === null) continue;
    const result = await outcomeHistory(outcome.historyId);
    if (!result.ok) {
      logger.warn("source unavailable", {
        source: POLYMARKET.id,
        contest: market.contest,
        reason: result.reason,
        detail: result.detail,
      });
      return result;
    }
    asOf = result.asOf > asOf ? result.asOf : asOf;
    series.push(mapPriceHistory(result.data, outcome));
  }
  return { ok: true, data: series, asOf, source: POLYMARKET };
};
