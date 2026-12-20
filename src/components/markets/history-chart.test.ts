import { describe, expect, it } from "vitest";

import {
  formatDay,
  historySpan,
  historySummary,
  toSamples,
} from "@/components/markets/history-chart.ts";
import type { MarketPriceSeries } from "@/lib/markets/types.ts";

const series = (label: string, prices: readonly [string, number][]): MarketPriceSeries => ({
  label,
  party: null,
  points: prices.map(([at, price]) => ({ at, price })),
});

const yes = series("A", [
  ["2026-11-01T00:00:00.000Z", 0.5],
  ["2026-12-18T15:00:00.000Z", 0.885],
]);

describe("toSamples", () => {
  it("turns prices into percent at each time", () => {
    expect(toSamples(yes)).toEqual([
      { at: Date.parse("2026-11-01T00:00:00.000Z"), value: 50 },
      { at: Date.parse("2026-12-18T15:00:00.000Z"), value: 88.5 },
    ]);
  });
});

describe("formatDay", () => {
  it("shows a bucket's UTC date in any time zone", () => {
    expect(formatDay("2026-11-01T00:00:00.000Z")).toBe("Nov 1, 2026");
  });
});

describe("historySummary", () => {
  it("gives each outcome's first and latest price", () => {
    expect(historySummary([yes])).toBe("A: 50% on Nov 1, 2026, 88.5% on Dec 18, 2026.");
  });

  it("skips an outcome with no points", () => {
    expect(historySummary([series("Empty", [])])).toBe("");
  });
});

describe("historySpan", () => {
  it("covers every series", () => {
    const other = series("B", [["2026-10-30T00:00:00.000Z", 0.4]]);
    expect(historySpan([yes, other])).toEqual({
      first: "2026-10-30T00:00:00.000Z",
      last: "2026-12-18T15:00:00.000Z",
    });
  });

  it("is undefined with nothing to draw", () => {
    expect(historySpan([])).toBeUndefined();
  });
});
