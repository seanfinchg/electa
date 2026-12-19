import { describe, expect, it } from "vitest";

import { groupContests } from "@/app/markets/markets-view.ts";
import { MARKET_CONTESTS } from "@/lib/markets/contests.ts";
import type { ContestMarkets } from "@/lib/markets/load.ts";

const hidden = MARKET_CONTESTS.map((contest): ContestMarkets => ({ kind: "hidden", contest }));

describe("groupContests", () => {
  it("puts every contest in its group, president first", () => {
    const groups = groupContests(hidden);
    expect(groups.map((group) => group.group)).toEqual([
      "2028-president",
      "2028-congress",
      "2027-governor",
    ]);
    expect(groups.flatMap((group) => group.contests)).toHaveLength(MARKET_CONTESTS.length);
  });

  it("leaves out groups with no contests", () => {
    const governors = hidden.filter((entry) => entry.contest.group === "2027-governor");
    expect(groupContests(governors).map((group) => group.title)).toEqual(["2027 governor races"]);
  });
});
