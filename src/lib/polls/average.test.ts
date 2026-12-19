import { describe, expect, it } from "vitest";

import { AVERAGE_METHOD, formatAverage, pollAverage } from "@/lib/polls/average.ts";
import type { Poll, PollAnswer, PollPopulation } from "@/lib/polls/types.ts";

type PollOptions = {
  id: string;
  pollster: string;
  endDate: string;
  answers: PollAnswer[];
  population?: PollPopulation;
  internal?: boolean;
};

const poll = (options: PollOptions): Poll => ({
  id: options.id,
  election: "2026-general",
  raceId: "2026-general-senate-TX",
  race: { office: "senate", state: "TX", special: false },
  pollster: options.pollster,
  sponsors: [],
  startDate: options.endDate,
  endDate: options.endDate,
  ...(options.population === undefined ? {} : { population: options.population }),
  internal: options.internal ?? false,
  answers: options.answers,
});

const a = (choice: string, percent: number): PollAnswer => ({ choice, percent });
const pair = (x: number, y: number) => [a("Talarico", x), a("Paxton", y)];
const MATCHUP = ["Talarico", "Paxton"] as const;

// Three pollsters on one day: the plain mean of each name's share.
const SAME_DAY = [
  poll({ id: "p1", pollster: "A", endDate: "2026-10-01", answers: pair(50, 40) }),
  poll({ id: "p2", pollster: "B", endDate: "2026-10-01", answers: pair(44, 46) }),
  poll({ id: "p3", pollster: "C", endDate: "2026-10-01", answers: pair(47, 43) }),
];

describe("pollAverage", () => {
  it("averages each name's share across pollsters, without rescaling to 100", () => {
    const average = pollAverage(SAME_DAY, MATCHUP);
    expect(average?.latest?.date).toBe("2026-10-01");
    expect(average?.latest?.values[0]).toBeCloseTo(47, 10);
    expect(average?.latest?.values[1]).toBeCloseTo(43, 10);
    expect(average?.latest?.pollIds).toEqual(["p1", "p2", "p3"]);
  });

  it("halves a poll's weight for every half-life of age", () => {
    const halfLife = AVERAGE_METHOD.halfLifeDays;
    expect(halfLife).toBe(14);
    const polls = [
      poll({ id: "old", pollster: "A", endDate: "2026-10-01", answers: pair(40, 40) }),
      poll({ id: "new1", pollster: "B", endDate: "2026-10-15", answers: pair(50, 40) }),
      poll({ id: "new2", pollster: "C", endDate: "2026-10-15", answers: pair(50, 40) }),
    ];
    // Weights on Oct 15: old 0.5, new 1 and 1. Talarico: (0.5*40 + 50 + 50) / 2.5 = 48.
    expect(pollAverage(polls, MATCHUP)?.latest?.values[0]).toBeCloseTo(48, 10);
  });

  it("shows nothing until enough pollsters are in the window", () => {
    expect(pollAverage(SAME_DAY.slice(0, 2), MATCHUP)).toBeUndefined();
    expect(AVERAGE_METHOD.minPollsters).toBe(3);
  });

  it("counts only the most recent poll from each pollster", () => {
    const polls = [
      ...SAME_DAY,
      poll({ id: "p1-new", pollster: "A", endDate: "2026-10-02", answers: pair(50, 40) }),
    ];
    const average = pollAverage(polls, MATCHUP);
    expect(average?.latest?.date).toBe("2026-10-02");
    expect(average?.latest?.pollIds).toEqual(["p1-new", "p2", "p3"]);
  });

  it("drops polls older than the window", () => {
    const polls = [
      poll({ id: "stale", pollster: "D", endDate: "2026-07-01", answers: pair(10, 90) }),
      ...SAME_DAY,
    ];
    expect(pollAverage(polls, MATCHUP)?.latest?.pollIds).not.toContain("stale");
  });

  it("keeps a poll that ended exactly at the edge of the window", () => {
    const edge = poll({ id: "edge", pollster: "D", endDate: "2026-08-02", answers: pair(1, 1) });
    // 2026-08-02 is 60 days before 2026-10-01.
    expect(pollAverage([edge, ...SAME_DAY], MATCHUP)?.latest?.pollIds).toContain("edge");
  });

  it("leaves out campaign internal polls", () => {
    const polls = [
      ...SAME_DAY,
      poll({
        id: "int",
        pollster: "D",
        endDate: "2026-10-01",
        answers: pair(90, 10),
        internal: true,
      }),
    ];
    expect(pollAverage(polls, MATCHUP)?.latest?.pollIds).not.toContain("int");
  });

  it("leaves out polls that didn't ask about both names", () => {
    const polls = [
      ...SAME_DAY,
      poll({ id: "other", pollster: "D", endDate: "2026-10-01", answers: [a("Cornyn", 50)] }),
    ];
    expect(pollAverage(polls, MATCHUP)?.latest?.pollIds).not.toContain("other");
  });

  it("counts a poll listed per population once, preferring likely voters", () => {
    const rows = [
      { id: "b-a", population: "a" },
      { id: "b-rv", population: "rv" },
      { id: "b-lv", population: "lv" },
    ] as const;
    const polls = [
      SAME_DAY[0],
      SAME_DAY[2],
      ...rows.map((row) =>
        poll({ ...row, pollster: "B", endDate: "2026-10-01", answers: pair(44, 46) }),
      ),
    ].filter((p) => p !== undefined);
    expect(pollAverage(polls, MATCHUP)?.latest?.pollIds).toEqual(["b-lv", "p1", "p3"]);
  });

  it("ranks a poll with no population after every stated one", () => {
    const polls = [
      SAME_DAY[0],
      SAME_DAY[2],
      poll({ id: "b-none", pollster: "B", endDate: "2026-10-01", answers: pair(44, 46) }),
      poll({
        id: "b-a",
        pollster: "B",
        endDate: "2026-10-01",
        answers: pair(44, 46),
        population: "a",
      }),
    ].filter((p) => p !== undefined);
    expect(pollAverage(polls, MATCHUP)?.latest?.pollIds).toContain("b-a");
  });

  it("breaks the line where a day has too few pollsters, and has no latest then", () => {
    const polls = [
      ...SAME_DAY,
      // 90 days later only one pollster is in the window.
      poll({ id: "late", pollster: "A", endDate: "2026-12-30", answers: pair(50, 40) }),
    ];
    const average = pollAverage(polls, MATCHUP);
    expect(average?.segments.map((run) => run.map((point) => point.date))).toEqual([
      ["2026-10-01"],
    ]);
    expect(average?.latest).toBeUndefined();
  });

  it("gives one point per day a counted poll ended, oldest first", () => {
    const polls = [
      ...SAME_DAY,
      poll({ id: "p4", pollster: "D", endDate: "2026-10-05", answers: pair(46, 44) }),
      poll({ id: "p5", pollster: "E", endDate: "2026-10-03", answers: pair(46, 44) }),
    ];
    const dates = pollAverage(polls, MATCHUP)
      ?.segments.flat()
      .map((point) => point.date);
    expect(dates).toEqual(["2026-10-01", "2026-10-03", "2026-10-05"]);
  });

  it("doesn't depend on the order polls arrive in", () => {
    const polls = [
      ...SAME_DAY,
      poll({ id: "p4", pollster: "D", endDate: "2026-10-05", answers: pair(46, 44) }),
    ];
    expect(pollAverage(polls.toReversed(), MATCHUP)).toEqual(pollAverage(polls, MATCHUP));
  });

  it("needs a matchup of two names", () => {
    expect(pollAverage(SAME_DAY, ["Talarico"])).toBeUndefined();
  });
});

describe("formatAverage", () => {
  it("shows one decimal place", () => {
    expect(formatAverage(47)).toBe("47.0%");
    expect(formatAverage(45.06)).toBe("45.1%");
  });
});
