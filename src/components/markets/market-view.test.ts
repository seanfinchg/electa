import { describe, expect, it } from "vitest";

import {
  formatPrice,
  formatVolume,
  MAX_SHOWN,
  notShownNote,
  splitOutcomes,
} from "@/components/markets/market-view.ts";
import type { MarketOutcome } from "@/lib/markets/types.ts";

const outcome = (label: string, price: number): MarketOutcome => ({
  label,
  party: null,
  price,
  volume: null,
  historyId: null,
});

describe("splitOutcomes", () => {
  it("keeps the given order and leaves out outcomes under 1%", () => {
    const split = splitOutcomes([outcome("A", 0.6), outcome("B", 0.3), outcome("C", 0.005)]);
    expect(split.shown.map((o) => o.label)).toEqual(["A", "B"]);
    expect(split.notShown).toBe(1);
  });

  it("shows at most the top eight", () => {
    const many = Array.from({ length: 12 }, (_, i) => outcome(`O${i}`, 0.05));
    const split = splitOutcomes(many);
    expect(split.shown).toHaveLength(MAX_SHOWN);
    expect(split.notShown).toBe(4);
  });
});

describe("formatPrice", () => {
  it("reads a price as a percentage of a dollar", () => {
    expect(formatPrice(0.885)).toBe("88.5%");
    expect(formatPrice(0.1)).toBe("10%");
  });
});

describe("formatVolume", () => {
  it("shortens large amounts", () => {
    expect(formatVolume(758_123_456)).toBe("$758.1M traded");
    expect(formatVolume(13_420.73)).toBe("$13.4K traded");
  });

  it("says when the source gives no volume", () => {
    expect(formatVolume(null)).toBe("Volume not given");
  });
});

describe("notShownNote", () => {
  it("says nothing when every outcome is shown", () => {
    expect(notShownNote(0)).toBeUndefined();
  });

  it("counts the outcomes left out", () => {
    expect(notShownNote(1)).toMatch(/^1 more outcome not shown/);
    expect(notShownNote(53)).toMatch(/^53 more outcomes not shown/);
  });
});
