import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { HistoryFileSchema } from "@/lib/history/schema.ts";
import { STATES } from "@/lib/geo/states.ts";
import { UPCOMING_ELECTIONS, type Contest } from "@/lib/schedule/calendar.ts";
import { SCHEDULE_SOURCES } from "@/lib/schedule/sources.ts";

const history = (office: "senate" | "governor") =>
  HistoryFileSchema.parse(JSON.parse(readFileSync(`public/history/${office}.json`, "utf8")));

// States with a regular (non-special) election for the office in `year`, per the history file.
const regularIn = (office: "senate" | "governor", year: number, senateClass?: number) =>
  Object.entries(history(office).seats)
    .filter(([, elections]) =>
      elections.some(
        (election) =>
          election.year === year &&
          election.special !== true &&
          (senateClass === undefined || election.senateClass === senateClass),
      ),
    )
    .map(([state]) => state)
    .toSorted();

const statesOf = (contests: readonly Contest[], office: Contest["office"], special: boolean) =>
  contests
    .filter((contest) => contest.office === office && contest.special === special)
    .map((contest) => contest.state)
    .toSorted();

const ALL = Object.values(UPCOMING_ELECTIONS).flatMap((election) => election.contests);

describe("UPCOMING_ELECTIONS 2028", () => {
  const { contests, date } = UPCOMING_ELECTIONS[2028];

  it("falls on the Tuesday after the first Monday in November", () => {
    expect(date).toBe("2028-11-07");
    expect(new Date(`${date}T12:00:00Z`).getUTCDay()).toBe(2);
  });

  it("puts every class III Senate seat up, the ones elected in 2022", () => {
    const regular = statesOf(contests, "senate", false);
    expect(regular).toHaveLength(34);
    expect(regular).toEqual(regularIn("senate", 2022, 3));
  });

  it("lists Tennessee's special as expected, from a news report", () => {
    const special = contests.find((contest) => contest.office === "senate" && contest.special);
    expect(special).toMatchObject({ state: "TN", status: "expected", senateClass: 1 });
    expect(special && SCHEDULE_SOURCES[special.basis].kind).toBe("news");
  });

  it("puts up the governors elected in 2024", () => {
    expect(statesOf(contests, "governor", false)).toEqual(regularIn("governor", 2024));
  });

  it("puts all 435 House seats up, at-large seats numbered 0", () => {
    const house = contests.filter((contest) => contest.office === "house");
    expect(house).toHaveLength(435);
    expect(house.find((contest) => contest.state === "WY")?.district).toBe(0);
    expect(house.filter((contest) => contest.state === "CA").map((c) => c.district)).toEqual(
      Array.from({ length: 52 }, (_, index) => index + 1),
    );
  });

  it("has one presidential contest", () => {
    expect(contests.filter((contest) => contest.office === "president")).toHaveLength(1);
  });
});

describe("UPCOMING_ELECTIONS 2027", () => {
  const { contests } = UPCOMING_ELECTIONS[2027];

  it("holds the Kentucky, Louisiana and Mississippi governor races", () => {
    expect(statesOf(contests, "governor", false)).toEqual(["KY", "LA", "MS"]);
  });

  it("gives Louisiana its own dates, the general only if no one wins a majority", () => {
    const louisiana = contests.find((contest) => contest.state === "LA");
    expect(louisiana?.dates.map((d) => [d.kind, d.date])).toEqual([
      ["primary", "2027-10-09"],
      ["general-if-no-majority", "2027-11-20"],
    ]);
  });

  it("marks Minnesota's Senate special as expected", () => {
    expect(contests.find((contest) => contest.state === "MN")).toMatchObject({
      office: "senate",
      special: true,
      status: "expected",
    });
  });
});

describe("every upcoming contest", () => {
  const states = new Set(STATES.map((state) => state.postal));

  it("names a real state, or the US for the presidency", () => {
    for (const contest of ALL)
      expect(
        contest.office === "president" ? contest.state === "US" : states.has(contest.state),
      ).toBe(true);
  });

  it("rests only on news sources when it's marked expected", () => {
    for (const contest of ALL)
      expect(SCHEDULE_SOURCES[contest.basis].kind === "news").toBe(contest.status === "expected");
  });

  it("lists its dates in order, each a real calendar day", () => {
    for (const contest of ALL) {
      const days = contest.dates.map((date) => date.date);
      expect(days).toEqual(days.toSorted());
      for (const day of days)
        expect(new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10)).toBe(day);
    }
  });
});
