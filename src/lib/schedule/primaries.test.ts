import { describe, expect, it } from "vitest";

import { byMonth, PRESIDENTIAL_CALENDARS_2028, statePrimaries } from "@/lib/schedule/primaries.ts";
import { SCHEDULE_SOURCES } from "@/lib/schedule/sources.ts";

describe("PRESIDENTIAL_CALENDARS_2028", () => {
  const democratic = PRESIDENTIAL_CALENDARS_2028.find((c) => c.party === "democratic");
  const republican = PRESIDENTIAL_CALENDARS_2028.find((c) => c.party === "republican");

  it("lists the DNC's six early contests in order, with dates in order", () => {
    expect(democratic?.contests.map((c) => c.state)).toEqual(["SC", "NV", "NH", "NM", "MI", "VA"]);
    const dates = democratic?.contests.map((c) => c.date ?? "") ?? [];
    expect(dates).toEqual(dates.toSorted());
    expect(dates[0]).toBe("2028-01-22");
  });

  it("puts Iowa first for the RNC with no date, since none is published", () => {
    expect(republican?.contests).toEqual([{ state: "IA", kind: "caucus", order: 1 }]);
    expect(republican && SCHEDULE_SOURCES[republican.source].kind).toBe("news");
  });
});

describe("statePrimaries", () => {
  it("lists 2027's primaries earliest first, runoffs included", () => {
    expect(statePrimaries(2027).map((p) => [p.date, p.contest.state, p.kind])).toEqual([
      ["2027-05-18", "KY", "primary"],
      ["2027-08-03", "MS", "primary"],
      ["2027-08-10", "MN", "primary"],
      ["2027-08-31", "MS", "primary-runoff"],
      ["2027-10-09", "LA", "primary"],
    ]);
  });

  it("lists nothing for 2028 until a state publishes its dates", () => {
    expect(statePrimaries(2028)).toEqual([]);
  });
});

describe("byMonth", () => {
  it("groups entries by month, months in order", () => {
    const grouped = byMonth([
      { date: "2027-08-31" },
      { date: "2027-05-18" },
      { date: "2027-08-03" },
    ]);
    expect(grouped.map(([month, entries]) => [month, entries.length])).toEqual([
      ["2027-05", 1],
      ["2027-08", 2],
    ]);
  });
});
