import { describe, expect, it } from "vitest";

import { delegationText, seatLine } from "@/app/states/[state]/state-view.ts";
import { toPastResult } from "@/lib/history/seat.ts";

// Synthetic result: Jane Doe beats John Roe 55 to 40 out of 100 votes.
const race = (
  overrides: { outcome?: "won" | "unopposed" | "no-winner"; special?: true; runoff?: true } = {},
) =>
  toPastResult({
    year: 2024,
    ...(overrides.special === undefined ? {} : { special: overrides.special }),
    ...(overrides.runoff === undefined ? {} : { runoff: overrides.runoff }),
    totalVotes: 100,
    candidates:
      overrides.outcome === "unopposed"
        ? [{ name: "JANE DOE", party: "democratic", label: "Democratic", votes: 100, won: true }]
        : [
            {
              name: "JANE DOE",
              party: "democratic",
              label: "Democratic",
              votes: 55,
              ...(overrides.outcome === "no-winner" ? {} : { won: true as const }),
            },
            { name: "JOHN ROE", party: "republican", label: "Republican", votes: 40 },
          ],
    outcome: overrides.outcome ?? "won",
    source: "cks-candidates",
  });

describe("seatLine", () => {
  it("names the winner with the source's party label and the lead in points", () => {
    expect(seatLine(race())).toEqual({ winner: "Jane Doe (Democratic)", lead: "15.0 points" });
  });

  it("says when the winner was unopposed", () => {
    expect(seatLine(race({ outcome: "unopposed" })).lead).toBe("Unopposed");
  });

  it("says when the winner was elected in an open primary the data doesn't carry", () => {
    const primary = toPastResult({
      year: 1990,
      candidates: [{ name: "JANE DOE", party: "democratic", label: "Democratic", won: true }],
      outcome: "primary-not-included",
      source: "medsl-house",
    });
    expect(seatLine(primary)).toEqual({
      winner: "Jane Doe (Democratic)",
      lead: "Won in the primary",
    });
  });

  it("says when the source records no winner", () => {
    expect(seatLine(race({ outcome: "no-winner" })).winner).toBe("No winner recorded");
  });
});

describe("delegationText", () => {
  it("lists each party's seats in the given order", () => {
    expect(
      delegationText([
        { party: "republican", seats: 10 },
        { party: "democratic", seats: 4 },
      ]),
    ).toBe("10 Republican, 4 Democratic");
  });
});
