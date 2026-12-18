import { describe, expect, it } from "vitest";

import { countSeries, leaderChanges } from "@/lib/results-history/series.ts";
import type { RaceSnapshot } from "@/lib/results-history/snapshot.ts";

const snap = (asOf: string, ana: number, bo: number, percentExpected?: number): RaceSnapshot => {
  const total = ana + bo;
  const share = (votes: number) => (total === 0 ? 0 : Math.round((votes / total) * 10_000) / 100);
  return {
    asOf,
    ...(percentExpected === undefined ? {} : { percentExpected }),
    candidates: [
      { name: "Ana", party: "democratic", votes: ana, percent: share(ana) },
      { name: "Bo", party: "republican", votes: bo, percent: share(bo) },
    ],
    status: "not-called",
  };
};

describe("countSeries", () => {
  it("puts recorded points in time order with the count and lead at each", () => {
    const series = countSeries([
      snap("2026-11-04T03:10:00Z", 700, 500, 60),
      snap("2026-11-04T03:00:00Z", 300, 200, 25),
    ]);
    expect(series.map((point) => point.asOf)).toEqual([
      "2026-11-04T03:00:00Z",
      "2026-11-04T03:10:00Z",
    ]);
    expect(series[0]).toMatchObject({
      counted: 500,
      percentExpected: 25,
      leader: { name: "Ana", party: "democratic" },
      leadVotes: 100,
      leadPoints: 20,
    });
    expect(series[1]?.counted).toBe(1200);
  });

  it("has no leader before votes are counted", () => {
    const [point] = countSeries([snap("2026-11-04T03:00:00Z", 0, 0)]);
    expect(point?.leader).toBeUndefined();
    expect(point?.counted).toBe(0);
  });
});

describe("leaderChanges", () => {
  it("lists each time the candidate ahead changed", () => {
    const series = countSeries([
      snap("2026-11-04T03:00:00Z", 300, 200),
      snap("2026-11-04T03:10:00Z", 400, 500),
      snap("2026-11-04T03:20:00Z", 700, 600),
    ]);
    expect(leaderChanges(series)).toEqual([
      { asOf: "2026-11-04T03:10:00Z", from: "Ana", to: "Bo" },
      { asOf: "2026-11-04T03:20:00Z", from: "Bo", to: "Ana" },
    ]);
  });

  it("doesn't count a tie as a change", () => {
    const series = countSeries([
      snap("2026-11-04T03:00:00Z", 300, 200),
      snap("2026-11-04T03:10:00Z", 500, 500),
      snap("2026-11-04T03:20:00Z", 700, 600),
    ]);
    expect(leaderChanges(series)).toEqual([]);
  });
});
