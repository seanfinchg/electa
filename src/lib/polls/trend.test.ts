import { describe, expect, it } from "vitest";

import { layoutTrend, trendSeries } from "@/lib/polls/trend.ts";
import type { Poll, PollAnswer } from "@/lib/polls/types.ts";

const poll = (id: string, endDate: string, answers: PollAnswer[]): Poll => ({
  id,
  election: "2026-general",
  raceId: "2026-general-senate-TX",
  race: { office: "senate", state: "TX", special: false },
  pollster: `Pollster ${id}`,
  sponsors: [],
  startDate: endDate,
  endDate,
  internal: false,
  answers,
});

const a = (choice: string, percent: number): PollAnswer => ({ choice, percent });

// Newest first, as groupByRace gives them.
const POLLS = [
  poll("p3", "2026-11-01", [a("Talarico", 50), a("Paxton", 43), a("Brown", 2)]),
  poll("p2", "2026-10-20", [a("Paxton", 47), a("Talarico", 46)]),
  // A hypothetical matchup from before the primary: not the same question.
  poll("p1", "2026-02-01", [a("Cornyn", 45), a("Talarico", 44)]),
  poll("p0", "2026-01-01", [a("Talarico", 40), a("Paxton", 44)]),
];

describe("trendSeries", () => {
  it("follows the two leading candidates of the latest poll, oldest poll first", () => {
    const series = trendSeries(POLLS);
    expect(series?.candidates).toEqual(["Talarico", "Paxton"]);
    expect(series?.points.map((point) => point.pollId)).toEqual(["p0", "p2", "p3"]);
    expect(series?.points.map((point) => point.shares)).toEqual([
      [40, 44],
      [46, 47],
      [50, 43],
    ]);
  });

  it("needs at least two polls of the matchup", () => {
    expect(trendSeries(POLLS.slice(0, 1))).toBeUndefined();
    expect(trendSeries([poll("x", "2026-10-01", [a("Only", 60)])])).toBeUndefined();
    expect(trendSeries([])).toBeUndefined();
  });
});

describe("layoutTrend", () => {
  const frame = { width: 600, height: 300, pad: 40 };

  it("spans the share axis between whole tens around the data", () => {
    const series = trendSeries(POLLS);
    if (series === undefined) throw new Error("expected a series");
    const layout = layoutTrend(series, frame);
    expect(layout.yTicks.map((tick) => tick.value)).toEqual([30, 40, 50, 60]);
    expect(layout.yTicks[0]?.y).toBe(260);
    expect(layout.yTicks.at(-1)?.y).toBe(40);
  });

  it("places the oldest poll at the left edge and the newest at the right", () => {
    const series = trendSeries(POLLS);
    if (series === undefined) throw new Error("expected a series");
    const layout = layoutTrend(series, frame);
    expect(layout.points[0]?.x).toBe(40);
    expect(layout.points.at(-1)?.x).toBe(560);
    expect(layout.xRange).toEqual({ from: "2026-01-01", to: "2026-11-01" });
  });

  it("centres polls that all ended on the same day", () => {
    const layout = layoutTrend(
      {
        candidates: ["A", "B"],
        points: [
          { pollId: "1", pollster: "X", date: "2026-10-01", shares: [50, 45] },
          { pollId: "2", pollster: "Y", date: "2026-10-01", shares: [48, 47] },
        ],
      },
      frame,
    );
    expect(layout.points.map((point) => point.x)).toEqual([300, 300]);
  });

  it("draws the average at the same scale, one line per name in each run", () => {
    const series = trendSeries(POLLS);
    if (series === undefined) throw new Error("expected a series");
    const average = {
      candidates: series.candidates,
      segments: [[{ date: "2026-11-01", values: [50, 40], pollIds: ["p3"] }]],
      latest: undefined,
    };
    const layout = layoutTrend(series, frame, average);
    const lines = layout.averageRuns[0]?.lines ?? [];
    expect(layout.averageRuns).toHaveLength(1);
    expect(lines.map((line) => line.map((point) => point.x))).toEqual([[560], [560]]);
    // 30% to 60% over 220 units from y = 40: 50% at 113.3, 40% at 186.7.
    expect(lines[0]?.[0]?.y).toBeCloseTo(113.333, 2);
    expect(lines[1]?.[0]?.y).toBeCloseTo(186.667, 2);
    expect(layoutTrend(series, frame).averageRuns).toEqual([]);
  });
});
