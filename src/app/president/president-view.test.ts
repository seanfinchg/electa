import { describe, expect, it } from "vitest";

import {
  byStateName,
  formatMargin,
  legend,
  parseYearParam,
  shapeStyles,
  stateHref,
  stateLabel,
} from "@/app/president/president-view.ts";
import type { PresidentYear, StatePresidentResult } from "@/lib/history/president.ts";

const result = (state: string, lead: "democratic" | "republican"): StatePresidentResult => {
  const dem = { name: "Anna Smith", party: "democratic" as const, partyLabel: "Democratic" };
  const rep = { name: "Ben Jones", party: "republican" as const, partyLabel: "Republican" };
  const [first, second] = lead === "democratic" ? [dem, rep] : [rep, dem];
  return {
    state,
    totalVotes: 100,
    otherVotes: 2,
    candidates: [
      { ...first, votes: 55, share: 55 },
      { ...second, votes: 43, share: 43 },
    ],
    marginPoints: 12,
  };
};

const year: PresidentYear = {
  year: 2024,
  states: [result("MS", "republican"), result("MO", "republican"), result("DC", "democratic")],
};

describe("stateLabel", () => {
  it("says who had the most votes and by what shares, in words", () => {
    expect(stateLabel(result("PA", "republican"))).toBe(
      "Pennsylvania: most votes for Ben Jones (Republican), 55.0% to 43.0% for Anna Smith (Democratic).",
    );
  });
});

describe("shapeStyles", () => {
  it("colours each state by the leader's party and links its history", () => {
    expect(shapeStyles(year)["DC"]).toMatchObject({ tone: "dem", href: "/president/state/dc" });
    expect(shapeStyles(year)["MO"]?.tone).toBe("rep");
  });
});

describe("legend", () => {
  it("counts states by the leader's party, most first", () => {
    expect(legend(year).map((item) => [item.tone, item.count])).toEqual([
      ["rep", 2],
      ["dem", 1],
    ]);
  });
});

describe("byStateName", () => {
  it("sorts by name, so Mississippi comes before Missouri", () => {
    expect(byStateName(year.states).map((state) => state.state)).toEqual(["DC", "MS", "MO"]);
  });
});

describe("parseYearParam", () => {
  it("accepts only years in the data", () => {
    expect(parseYearParam("2024", [2024, 2020])).toBe(2024);
    expect(parseYearParam("2028", [2024, 2020])).toBeUndefined();
    expect(parseYearParam("abc", [2024])).toBeUndefined();
  });
});

describe("formatMargin and stateHref", () => {
  it("formats margins in points and links lowercase state slugs", () => {
    expect(formatMargin(4.26)).toBe("4.3 pts");
    expect(formatMargin(undefined)).toBe("–");
    expect(stateHref("PA")).toBe("/president/state/pa");
  });
});
