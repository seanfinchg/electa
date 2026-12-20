import "server-only";

import { cacheLife } from "next/cache";

import { env } from "@/env.ts";
import { logger } from "@/lib/logger.ts";
import type { MarketContestId } from "@/lib/markets/contests.ts";
import type { Market } from "@/lib/markets/types.ts";
import { fetchSource, unavailable, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { POLYMARKET_EVENTS } from "@/lib/sources/polymarket/events.ts";
import { mapEvent, type MappedEvent } from "@/lib/sources/polymarket/map.ts";
import { PolymarketEventsSchema } from "@/lib/sources/polymarket/schema.ts";
import { POLYMARKET } from "@/lib/sources/polymarket/source.ts";
import { lastGoodStore } from "@/lib/sources/last-good.ts";

// Last good copies of these reads (src/lib/sources/last-good.ts).
const lastGood = lastGoodStore<Market>(logger);

// The Polymarket market for one Electa contest, or undefined when the reviewed table has none.
export const polymarketMarket = async (
  contest: MarketContestId,
): Promise<SourceResult<Market> | undefined> => {
  "use cache";
  // Prices move all day, but nothing here is election-night data (D-35): five minutes keeps the
  // page current at a few requests an hour per event, far under Gamma's 500 per 10 s.
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });

  const mapping = POLYMARKET_EVENTS.find((row) => row.contest === contest);
  if (mapping === undefined) return undefined;
  // When Polymarket fails, the last good copy this server read (memory only: its terms grant a
  // personal licence, so nothing is committed or stored beyond what the page shows).
  return lastGood.serve(`${POLYMARKET.id}:${contest}`, await readMarket(contest, mapping));
};

const readMarket = async (
  contest: MarketContestId,
  mapping: (typeof POLYMARKET_EVENTS)[number],
): Promise<SourceResult<Market>> => {
  const result = await fetchSource({
    source: POLYMARKET,
    url: `https://gamma-api.polymarket.com/events?id=${encodeURIComponent(mapping.eventId)}`,
    schema: PolymarketEventsSchema,
    userAgent: env.ELECTA_USER_AGENT,
  });
  if (!result.ok) {
    logger.warn("source unavailable", {
      source: POLYMARKET.id,
      contest,
      reason: result.reason,
      detail: result.detail,
    });
    return result;
  }
  const [event] = result.data;
  const mapped: MappedEvent =
    event === undefined
      ? { ok: false, detail: `Event ${mapping.eventId} not found` }
      : mapEvent(event, mapping);
  if (!mapped.ok) {
    logger.warn("source unavailable", { source: POLYMARKET.id, contest, detail: mapped.detail });
    return unavailable(POLYMARKET, "schema", mapped.detail);
  }
  return { ...result, data: mapped.market };
};
