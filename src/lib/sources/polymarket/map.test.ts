import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import type { MarketOutcome } from "@/lib/markets/types.ts";
import { POLYMARKET_EVENTS, type PolymarketMapping } from "@/lib/sources/polymarket/events.ts";
import { byPrice, mapEvent, mapPriceHistory } from "@/lib/sources/polymarket/map.ts";
import {
  PolymarketEventsSchema,
  PolymarketPriceHistorySchema,
  type PolymarketEvent,
} from "@/lib/sources/polymarket/schema.ts";

// Trimmed real responses recorded on 2026-12-18 (see fixtures/polymarket/README.md).
const fixture = (eventId: string): PolymarketEvent => {
  const events = PolymarketEventsSchema.parse(
    JSON.parse(
      readFileSync(
        new URL(`../../../../fixtures/polymarket/event-${eventId}.json`, import.meta.url),
        "utf8",
      ),
    ),
  );
  const [event] = events;
  if (event === undefined) throw new Error(`fixture ${eventId} is empty`);
  return event;
};

const mapping = (contest: PolymarketMapping["contest"]): PolymarketMapping => {
  const row = POLYMARKET_EVENTS.find((entry) => entry.contest === contest);
  if (row === undefined) throw new Error(`no mapping for ${contest}`);
  return row;
};

const mapped = (contest: PolymarketMapping["contest"]) => {
  const row = mapping(contest);
  const result = mapEvent(fixture(row.eventId), row);
  if (!result.ok) throw new Error(result.detail);
  return result.market;
};

describe("mapEvent", () => {
  it("reads a party market with prices as Polymarket reports them", () => {
    const market = mapped("2028-senate-control");
    expect(market.title).toBe("Which party will win the Senate in 2028?");
    expect(market.url).toBe("https://polymarket.com/event/which-party-will-win-the-senate-in-2028");
    expect(market.updatedAt).toBe("2026-12-18T15:58:28.365862Z");
    expect(market.outcomes.map(({ label, party, price }) => ({ label, party, price }))).toEqual([
      { label: "Democratic Party", party: "democratic", price: 0.885 },
      { label: "Republican Party", party: "republican", price: 0.115 },
    ]);
  });

  it("leaves out placeholder, inactive and unpriced markets", () => {
    const market = mapped("2028-house-control");
    expect(market.outcomes.map((outcome) => outcome.label)).toEqual([
      "Democratic Party",
      "Republican Party",
    ]);
    const nominee = mapped("2028-nominee-republican");
    expect(nominee.outcomes.some((outcome) => outcome.label.startsWith("Person "))).toBe(false);
    // Inactive in the recording, with a 0.49 price that isn't a live bet.
    expect(nominee.outcomes.some((outcome) => outcome.label === "Robert F. Kennedy Jr.")).toBe(
      false,
    );
  });

  it("gives candidates no party, since the source doesn't", () => {
    const market = mapped("2028-president");
    expect(market.outcomes.length).toBe(10);
    expect(market.outcomes.every((outcome) => outcome.party === null)).toBe(true);
  });

  it("orders outcomes by price, highest first", () => {
    const prices = mapped("2028-nominee-democratic").outcomes.map((outcome) => outcome.price);
    expect(prices).toEqual(prices.toSorted((a, b) => b - a));
    expect(mapped("2028-nominee-democratic").outcomes[0]?.label).toBe("Jon Ossoff");
  });

  it("keeps each outcome's volume and the yes token for its history", () => {
    const [democratic] = mapped("2028-senate-control").outcomes;
    expect(democratic?.volume).toBeCloseTo(9342.188814);
    expect(democratic?.historyId).toBe(
      "107686499877485449924367999469398399830763342800088287876210949278091737240101",
    );
  });

  it("refuses an event that doesn't match the reviewed id and slug", () => {
    const result = mapEvent(fixture("1284996"), mapping("2028-house-control"));
    expect(result.ok).toBe(false);
  });
});

const outcome = (label: string, price: number): MarketOutcome => ({
  label,
  party: null,
  price,
  volume: null,
  historyId: null,
});

describe("byPrice", () => {
  it("breaks price ties by label", () => {
    expect([outcome("B", 0.2), outcome("A", 0.2), outcome("C", 0.5)].toSorted(byPrice)).toEqual([
      outcome("C", 0.5),
      outcome("A", 0.2),
      outcome("B", 0.2),
    ]);
  });
});

const history = (side: "dem" | "rep") =>
  PolymarketPriceHistorySchema.parse(
    JSON.parse(
      readFileSync(
        new URL(
          `../../../../fixtures/polymarket/prices-history-senate-2028-${side}.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    ),
  );

describe("mapPriceHistory", () => {
  it("reads daily prices oldest first, with times in UTC", () => {
    const series = mapPriceHistory(history("dem"), {
      label: "Democratic Party",
      party: "democratic",
    });
    expect(series.label).toBe("Democratic Party");
    expect(series.points).toHaveLength(47);
    expect(series.points[0]).toEqual({ at: "2026-10-30T00:00:00.000Z", price: 0.505 });
    const times = series.points.map((point) => point.at);
    expect(times).toEqual(times.toSorted());
    expect(series.points.at(-1)?.price).toBe(0.885);
  });
});
