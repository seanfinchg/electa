import { describe, expect, it } from "vitest";

import { daysUntil, ELECTIONS, isSenateSpecial } from "@/lib/elections.ts";

const general = ELECTIONS["2026-general"];

describe("daysUntil", () => {
  it("is 0 on Election Day in Eastern time", () => {
    expect(daysUntil(general, new Date("2026-11-03T12:00:00Z"))).toBe(0);
  });

  it("counts by the Eastern calendar day, not UTC", () => {
    // 02:00 UTC on Nov 4 is still the evening of Nov 3 in New York (and Los Angeles).
    expect(daysUntil(general, new Date("2026-11-04T02:00:00Z"))).toBe(0);
    expect(daysUntil(general, new Date("2026-11-04T06:00:00Z"))).toBe(-1);
  });

  it("is positive before and negative after", () => {
    expect(daysUntil(general, new Date("2026-10-27T15:00:00Z"))).toBe(7);
    expect(daysUntil(general, new Date("2026-11-10T15:00:00Z"))).toBe(-7);
  });
});

describe("isSenateSpecial", () => {
  it("marks the 2026 Florida and Ohio seats as specials", () => {
    expect(isSenateSpecial("2026-general", "FL")).toBe(true);
    expect(isSenateSpecial("2026-general", "OH")).toBe(true);
    expect(isSenateSpecial("2026-general", "MI")).toBe(false);
  });
});
