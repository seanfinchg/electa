import "server-only";

import { cacheLife } from "next/cache";

import { env } from "@/env.ts";
import { logger } from "@/lib/logger.ts";
import type { Market, MarketPriceSeries } from "@/lib/markets/types.ts";
import { fetchSource, type SourceMeta, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { mapPriceHistory } from "@/lib/sources/polymarket/map.ts";
import {
  PolymarketPriceHistorySchema,
  type PolymarketPriceHistory,
} from "@/lib/sources/polymarket/schema.ts";
import { POLYMARKET } from "@/lib/sources/polymarket/source.ts";
import { lastGoodStore } from "@/lib/sources/last-good.ts";

// Last good copies of these reads (src/lib/sources/last-good.ts).
const lastGood = lastGoodStore<PolymarketPriceHistory>(logger);

// How many outcomes a chart follows: the two highest-priced now, like the poll charts' matchup.
const CHARTED = 2;

const outcomeHistory = async (historyId: string) => {
  "use cache";
  // Daily buckets: refreshing hourly is plenty, far under the 200 requests per 10 s limit.
  cacheLife({ stale: 300, revalidate: 3600, expire: 86_400 });
  const result = await fetchSource({
    source: POLYMARKET,
    url: `https://data-api.polymarket.com/v2/prices-history?token_id=${encodeURIComponent(historyId)}&interval=max&bucket_seconds=86400`,
    schema: PolymarketPriceHistorySchema,
    userAgent: env.ELECTA_USER_AGENT,
  });
  // The last good copy this server read when Polymarket fails (memory only, as for prices).
  return lastGood.serve(`${POLYMARKET.id}:history:${historyId}`, result);
};

// Daily price history for a market's two highest-priced outcomes. One failed series fails the
// chart, so it never shows one outcome without the other.
export const polymarketPriceSeries = async (
  market: Market,
): Promise<SourceResult<readonly MarketPriceSeries[]>> => {
  const series: MarketPriceSeries[] = [];
  let asOf = new Date(0).toISOString();
  // A saved copy in either series marks the chart as saved, dated by its oldest copy.
  let saved: { source: SourceMeta; asOf: string } | undefined;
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
    if (result.source.savedCopy !== undefined && (saved === undefined || result.asOf < saved.asOf))
      saved = { source: result.source, asOf: result.asOf };
    series.push(mapPriceHistory(result.data, outcome));
  }
  return saved === undefined
    ? { ok: true, data: series, asOf, source: POLYMARKET }
    : { ok: true, data: series, asOf: saved.asOf, source: saved.source };
};
