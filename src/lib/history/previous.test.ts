import { describe, expect, it } from "vitest";

import { previousElection, senateClassOf } from "@/lib/history/previous.ts";
import { toPastResult, type PastResult } from "@/lib/history/seat.ts";

const result = (overrides: { year: number; senateClass?: 1 | 2 | 3; runoff?: true }): PastResult =>
  toPastResult({
    year: overrides.year,
    ...(overrides.senateClass === undefined ? {} : { senateClass: overrides.senateClass }),
    ...(overrides.runoff === undefined ? {} : { runoff: overrides.runoff }),
    totalVotes: 100,
    candidates: [
      { name: "JANE DOE", party: "democratic", label: "Democratic", votes: 51, won: true },
      { name: "JOHN ROE", party: "republican", label: "Republican", votes: 49 },
    ],
    outcome: "won",
    source: "cks-candidates",
  });

const senate = { office: "senate", state: "GA", special: false } as const;

describe("senateClassOf", () => {
  it("follows the six-year rotation", () => {
    expect(senateClassOf(2024)).toBe(1);
    expect(senateClassOf(2026)).toBe(2);
    expect(senateClassOf(2028)).toBe(3);
    expect(senateClassOf(2020)).toBe(2);
  });

  it("gives no class for an odd year", () => {
    expect(senateClassOf(2025)).toBeUndefined();
  });
});

describe("previousElection", () => {
  it("finds the last election for the same Senate class", () => {
    const results = [
      result({ year: 2022, senateClass: 3 }),
      result({ year: 2020, senateClass: 2 }),
      result({ year: 2014, senateClass: 2 }),
    ];
    const previous = previousElection(results, senate, 2026);
    expect(previous.kind === "found" && previous.result.year).toBe(2020);
  });

  it("prefers the runoff that decided the seat over its first round", () => {
    const results = [
      result({ year: 2020, senateClass: 2 }),
      result({ year: 2020, senateClass: 2, runoff: true }),
    ];
    const previous = previousElection(results, senate, 2026);
    expect(previous.kind === "found" && previous.result.runoff).toBe(true);
  });

  it("ignores elections from the same year or later", () => {
    const results = [result({ year: 2026 }), result({ year: 2022 })];
    const previous = previousElection(results, { ...senate, office: "governor" }, 2026);
    expect(previous.kind === "found" && previous.result.year).toBe(2022);
  });

  it("doesn't compare House races or specials", () => {
    expect(
      previousElection([], { office: "house", state: "PA", district: 7, special: false }, 2026),
    ).toEqual({ kind: "not-compared", reason: "house-lines" });
    expect(previousElection([], { ...senate, special: true }, 2026)).toEqual({
      kind: "not-compared",
      reason: "special",
    });
  });

  it("says when the seat has no earlier election", () => {
    expect(previousElection([result({ year: 2018, senateClass: 1 })], senate, 2026)).toEqual({
      kind: "none",
    });
  });
});
