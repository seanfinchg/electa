import { describe, expect, it } from "vitest";

import { byNewest, groupByRace, raceSlug, raceTitle } from "@/lib/polls/group.ts";
import type { Poll } from "@/lib/polls/types.ts";

const poll = (overrides: Partial<Poll>): Poll => ({
  id: "p1",
  election: "2026-general",
  raceId: "2026-general-senate-MI",
  race: { office: "senate", state: "MI", special: false },
  pollster: "Pollster A",
  sponsors: [],
  startDate: "2026-10-01",
  endDate: "2026-10-03",
  internal: false,
  answers: [{ choice: "Candidate A", percent: 50 }],
  ...overrides,
});

describe("raceSlug", () => {
  it("names statewide, special, district and at-large races", () => {
    expect(raceSlug({ office: "senate", state: "MI", special: false })).toBe("MI");
    expect(raceSlug({ office: "senate", state: "OH", special: true })).toBe("OH-special");
    expect(raceSlug({ office: "house", state: "PA", district: 7, special: false })).toBe("PA-07");
    expect(raceSlug({ office: "house", state: "AK", district: 0, special: false })).toBe("AK-AL");
  });
});

describe("raceTitle", () => {
  it("names the place the way the rest of the site does", () => {
    expect(raceTitle({ office: "governor", state: "GA", special: false })).toBe("Georgia");
    expect(raceTitle({ office: "senate", state: "OH", special: true })).toBe("Ohio (special)");
    expect(raceTitle({ office: "house", state: "PA", district: 7, special: false })).toBe(
      "Pennsylvania's 7th District",
    );
    expect(raceTitle({ office: "house", state: "AK", district: 0, special: false })).toBe(
      "Alaska at-large",
    );
  });
});

describe("byNewest", () => {
  it("orders by end date, then start date, then pollster", () => {
    const polls = [
      poll({ id: "a", endDate: "2026-10-01", pollster: "B" }),
      poll({ id: "b", endDate: "2026-10-05", startDate: "2026-10-01", pollster: "Z" }),
      poll({ id: "c", endDate: "2026-10-05", startDate: "2026-10-03", pollster: "Y" }),
      poll({ id: "d", endDate: "2026-10-05", startDate: "2026-10-03", pollster: "X" }),
    ];
    expect(polls.toSorted(byNewest).map((p) => p.id)).toEqual(["d", "c", "b", "a"]);
  });
});

describe("groupByRace", () => {
  it("groups polls by race, newest poll first in each", () => {
    const groups = groupByRace([
      poll({ id: "mi-old", endDate: "2026-09-01" }),
      poll({ id: "mi-new", endDate: "2026-10-30" }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      raceId: "2026-general-senate-MI",
      slug: "MI",
      title: "Michigan",
    });
    expect(groups[0]?.polls.map((p) => p.id)).toEqual(["mi-new", "mi-old"]);
  });

  it("lists the race polled most recently first, then by name", () => {
    const groups = groupByRace([
      poll({ id: "mi", endDate: "2026-10-01" }),
      poll({
        id: "tx",
        raceId: "2026-general-senate-TX",
        race: { office: "senate", state: "TX", special: false },
        endDate: "2026-10-20",
      }),
      poll({
        id: "ga",
        raceId: "2026-general-senate-GA",
        race: { office: "senate", state: "GA", special: false },
        endDate: "2026-10-01",
      }),
    ]);
    expect(groups.map((group) => group.title)).toEqual(["Texas", "Georgia", "Michigan"]);
  });

  it("returns nothing for no polls", () => {
    expect(groupByRace([])).toEqual([]);
  });
});
