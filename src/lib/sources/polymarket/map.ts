import type { Market, MarketOutcome, MarketPriceSeries } from "@/lib/markets/types.ts";
import type { PolymarketMapping } from "@/lib/sources/polymarket/events.ts";
import type {
  PolymarketEvent,
  PolymarketMarket,
  PolymarketPriceHistory,
} from "@/lib/sources/polymarket/schema.ts";
import { POLYMARKET, polymarketEventUrl } from "@/lib/sources/polymarket/source.ts";

export type MappedEvent = { ok: true; market: Market } | { ok: false; detail: string };

// One outcome per open yes/no market. Placeholders, closed markets and markets not taking
// orders are left out: their prices (often 0.5) aren't traders' bets.
const toOutcome = (
  market: PolymarketMarket,
  parties: Readonly<Record<string, MarketOutcome["party"]>>,
): MarketOutcome | undefined => {
  if (!market.active || market.closed || !market.acceptingOrders) return undefined;
  const yes = market.outcomes?.indexOf("Yes") ?? -1;
  const price = market.outcomePrices?.[yes];
  if (yes < 0 || price === undefined) return undefined;
  const title = market.groupItemTitle?.trim();
  const label = title === undefined || title === "" ? market.question : title;
  return {
    label,
    party: Object.hasOwn(parties, label) ? (parties[label] ?? null) : null,
    price,
    volume: market.volume ?? null,
    historyId: market.clobTokenIds?.[yes] ?? null,
  };
};

export const byPrice = (a: MarketOutcome, b: MarketOutcome): number =>
  b.price - a.price || a.label.localeCompare(b.label, "en");

export const mapEvent = (event: PolymarketEvent, mapping: PolymarketMapping): MappedEvent => {
  if (event.id !== mapping.eventId || event.slug !== mapping.slug) {
    return {
      ok: false,
      detail: `Expected event ${mapping.eventId} (${mapping.slug}), got ${event.id} (${event.slug})`,
    };
  }
  const parties = mapping.parties ?? {};
  const outcomes = event.markets
    .map((market) => toOutcome(market, parties))
    .filter((outcome) => outcome !== undefined)
    .toSorted(byPrice);
  return {
    ok: true,
    market: {
      contest: mapping.contest,
      source: POLYMARKET,
      title: event.title,
      url: polymarketEventUrl(event.slug),
      updatedAt: event.updatedAt ?? null,
      volume: event.volume ?? null,
      outcomes,
    },
  };
};

// Daily prices for one outcome, oldest first.
export const mapPriceHistory = (
  history: PolymarketPriceHistory,
  outcome: Pick<MarketOutcome, "label" | "party">,
): MarketPriceSeries => ({
  label: outcome.label,
  party: outcome.party,
  points: history.data
    .toSorted((a, b) => a.timestamp - b.timestamp)
    .map((point) => ({ at: new Date(point.timestamp * 1000).toISOString(), price: point.price })),
});
