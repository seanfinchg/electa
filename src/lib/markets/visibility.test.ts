import { describe, expect, it } from "vitest";

import { marketsHidden } from "@/lib/markets/visibility.ts";

const contest = { votingDay: "2028-11-07" };

describe("marketsHidden", () => {
  it("shows markets before the voting day", () => {
    expect(marketsHidden(contest, new Date("2028-11-06T12:00:00Z"))).toBe(false);
  });

  it("hides markets from midnight Eastern on the voting day", () => {
    // 23:59 on 6 Nov in New York, already 7 Nov in UTC.
    expect(marketsHidden(contest, new Date("2028-11-07T04:59:00Z"))).toBe(false);
    expect(marketsHidden(contest, new Date("2028-11-07T05:00:00Z"))).toBe(true);
  });

  it("keeps them hidden after the voting day", () => {
    expect(marketsHidden(contest, new Date("2029-01-01T00:00:00Z"))).toBe(true);
  });
});
