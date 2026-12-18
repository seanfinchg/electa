import { describe, expect, it } from "vitest";

import { toPastResult, type PastResult } from "@/lib/history/seat.ts";
import { stateSummary, winnerParty } from "@/lib/history/state-summary.ts";

type Options = {
  year: number;
  winner?: "democratic" | "republican";
  senateClass?: 1 | 2 | 3;
  special?: true;
  runoff?: true;
  outcome?: "won" | "runoff-not-included";
};

// Synthetic results: a two-candidate race won by `winner` 55 to 45.
const result = ({
  year,
  winner = "democratic",
  senateClass,
  special,
  runoff,
  outcome = "won",
}: Options): PastResult => {
  const loser = winner === "democratic" ? "republican" : "democratic";
  return toPastResult({
    year,
    ...(senateClass === undefined ? {} : { senateClass }),
    ...(special === undefined ? {} : { special }),
    ...(runoff === undefined ? {} : { runoff }),
    totalVotes: 100,
    candidates: [
      {
        name: "ALEX WINNER",
        party: winner,
        label: winner,
        votes: 55,
        ...(outcome === "won" ? { won: true as const } : {}),
      },
      { name: "SAM SECOND", party: loser, label: loser, votes: 45 },
    ],
    outcome,
    source: "cks-candidates",
  });
};

const empty = { senate: {}, governor: {}, house: {} };

describe("stateSummary", () => {
  it("takes the latest election for each Senate class, runoffs before first rounds", () => {
    const summary = stateSummary(
      {
        ...empty,
        senate: {
          GA: [
            result({ year: 2022, senateClass: 3, outcome: "runoff-not-included" }),
            result({ year: 2022, senateClass: 3, runoff: true, winner: "democratic" }),
            result({ year: 2016, senateClass: 3, winner: "republican" }),
            result({ year: 2020, senateClass: 2, winner: "democratic" }),
          ],
        },
      },
      "GA",
    );
    expect(
      summary.senate.map((seat) => [seat.senateClass, seat.result.year, seat.result.runoff]),
    ).toEqual([
      [2, 2020, false],
      [3, 2022, true],
    ]);
  });

  it("takes the latest governor election", () => {
    const summary = stateSummary(
      {
        ...empty,
        governor: { VT: [result({ year: 2020 }), result({ year: 2024, winner: "republican" })] },
      },
      "VT",
    );
    expect(summary.governor?.result.year).toBe(2024);
  });

  it("lists House districts of the latest regular year and counts the delegation", () => {
    const summary = stateSummary(
      {
        ...empty,
        house: {
          "NC-02": [result({ year: 2024, winner: "democratic" })],
          "NC-01": [result({ year: 2024, winner: "republican" }), result({ year: 2022 })],
          "NC-03": [result({ year: 2024, winner: "republican" })],
          // Last held on older lines; not part of the current delegation.
          "NC-14": [result({ year: 2010 })],
          "NC-09": [result({ year: 2025, special: true })],
          "SC-01": [result({ year: 2024 })],
        },
      },
      "NC",
    );
    expect(summary.houseYear).toBe(2024);
    expect(summary.house.map((seat) => seat.seat)).toEqual(["NC-01", "NC-02", "NC-03"]);
    expect(summary.delegation).toEqual([
      { party: "republican", seats: 2 },
      { party: "democratic", seats: 1 },
    ]);
  });

  it("is empty for a state with no data", () => {
    expect(stateSummary(empty, "DC")).toEqual({ senate: [], house: [], delegation: [] });
  });
});

describe("winnerParty", () => {
  it("gives the winner's party, or nothing when no winner is recorded", () => {
    expect(winnerParty(result({ year: 2020, winner: "republican" }))).toBe("republican");
    expect(winnerParty(result({ year: 2020, outcome: "runoff-not-included" }))).toBeUndefined();
  });
});
