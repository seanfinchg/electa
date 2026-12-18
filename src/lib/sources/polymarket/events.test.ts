import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { MARKET_CONTESTS } from "@/lib/markets/contests.ts";
import { POLYMARKET_EVENTS } from "@/lib/sources/polymarket/events.ts";
import { PolymarketEventsSchema } from "@/lib/sources/polymarket/schema.ts";

const recorded = (eventId: string) =>
  PolymarketEventsSchema.parse(
    JSON.parse(
      readFileSync(
        new URL(`../../../../fixtures/polymarket/event-${eventId}.json`, import.meta.url),
        "utf8",
      ),
    ),
  )[0];

describe("POLYMARKET_EVENTS", () => {
  it("ties each Electa contest to at most one event", () => {
    const contests = POLYMARKET_EVENTS.map((row) => row.contest);
    expect(new Set(contests).size).toBe(contests.length);
    const known = new Set<string>(MARKET_CONTESTS.map((contest) => contest.id));
    expect(contests.every((contest) => known.has(contest))).toBe(true);
  });

  it.each(POLYMARKET_EVENTS)("matches the recorded event for $contest", (row) => {
    const event = recorded(row.eventId);
    expect(event?.id).toBe(row.eventId);
    expect(event?.slug).toBe(row.slug);
  });

  it.each(POLYMARKET_EVENTS.filter((row) => row.parties !== undefined))(
    "names a party only for outcome labels the event uses ($contest)",
    (row) => {
      const labels = new Set(recorded(row.eventId)?.markets.map((m) => m.groupItemTitle));
      expect(Object.keys(row.parties ?? {}).every((label) => labels.has(label))).toBe(true);
    },
  );
});
