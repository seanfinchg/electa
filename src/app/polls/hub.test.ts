import { describe, expect, it } from "vitest";

import { hubRows, isHubSort, oldestAsOf, sortHubRows, type HubRow } from "@/app/polls/hub.ts";
import type { PollRace } from "@/lib/polls/group.ts";
import type { Poll } from "@/lib/polls/types.ts";

const poll = (id: string, pollster: string, endDate: string, shares: [number, number]): Poll => ({
  id,
  election: "2026-general",
  raceId: "2026-general-senate-MI",
  race: { office: "senate", state: "MI", special: false },
  pollster,
  sponsors: [],
  startDate: endDate,
  endDate,
  internal: false,
  answers: [
    { choice: "Candidate A", percent: shares[0] },
    { choice: "Candidate B", percent: shares[1] },
  ],
});

const race = (polls: Poll[]): PollRace => ({
  raceId: "2026-general-senate-MI",
  slug: "MI",
  title: "Michigan",
  race: { office: "senate", state: "MI", special: false },
  polls,
});

describe("hubRows", () => {
  it("summarises a race with its latest poll and Electa's average", () => {
    const rows = hubRows("senate", [
      race([
        poll("3", "C", "2026-10-03", [50, 40]),
        poll("2", "B", "2026-10-03", [44, 46]),
        poll("1", "A", "2026-10-03", [47, 43]),
      ]),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      office: "senate",
      title: "Michigan",
      href: "/polls/senate/MI",
      pollCount: 3,
      latestEnd: "2026-10-03",
    });
    expect(rows[0]?.average?.date).toBe("2026-10-03");
    expect(rows[0]?.average?.shares.map((share) => share.name)).toEqual([
      "Candidate A",
      "Candidate B",
    ]);
    expect(rows[0]?.average?.shares[0]?.value).toBeCloseTo(47, 10);
  });

  it("leaves the average out when there are too few pollsters", () => {
    const rows = hubRows("senate", [race([poll("1", "A", "2026-10-03", [47, 43])])]);
    expect(rows[0]?.average).toBeUndefined();
  });

  it("skips a race without polls", () => {
    expect(hubRows("senate", [race([])])).toEqual([]);
  });
});

const row = (key: string, title: string, latestEnd: string, pollCount: number): HubRow => ({
  key,
  office: "senate",
  officeTitle: "Senate",
  title,
  href: `/polls/senate/${key}`,
  pollCount,
  latestEnd,
  latestPollster: "X",
});

const ROWS = [
  row("a", "Alabama", "2026-10-01", 9),
  row("b", "Georgia", "2026-10-05", 2),
  row("c", "Maine", "2026-10-05", 4),
  row("d", "Ohio", "2026-09-01", 9),
];

describe("sortHubRows", () => {
  it("puts the most recent poll first, then the most polls", () => {
    expect(sortHubRows(ROWS, "recent").map((r) => r.key)).toEqual(["c", "b", "a", "d"]);
  });

  it("puts the most polled race first, then the most recent", () => {
    expect(sortHubRows(ROWS, "count").map((r) => r.key)).toEqual(["a", "d", "c", "b"]);
  });

  it("breaks full ties by name", () => {
    const tied = [row("z", "Zeta", "2026-10-01", 1), row("y", "Alpha", "2026-10-01", 1)];
    expect(sortHubRows(tied, "recent").map((r) => r.key)).toEqual(["y", "z"]);
  });
});

describe("isHubSort", () => {
  it("accepts only the known sorts", () => {
    expect(isHubSort("count")).toBe(true);
    expect(isHubSort("party")).toBe(false);
  });
});

describe("oldestAsOf", () => {
  it("takes the oldest fetch among sources that loaded", () => {
    expect(
      oldestAsOf([
        { ok: true, asOf: "2026-12-18T10:00:00.000Z" },
        { ok: false },
        { ok: true, asOf: "2026-12-18T09:00:00.000Z" },
      ]),
    ).toBe("2026-12-18T09:00:00.000Z");
  });

  it("has no time when nothing loaded", () => {
    expect(oldestAsOf([{ ok: false }])).toBeUndefined();
  });
});
