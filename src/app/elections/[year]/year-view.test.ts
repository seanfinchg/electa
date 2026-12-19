import { describe, expect, it } from "vitest";

import {
  contestTitle,
  formatDay,
  groupByOffice,
  houseByState,
  parseElectionYear,
  pastResultsHref,
  sourcesUsed,
  splitShared,
  statusNote,
  upcomingElection,
} from "@/app/elections/[year]/year-view.ts";
import type { Contest } from "@/lib/schedule/calendar.ts";

const contest = (overrides: Partial<Contest>): Contest => ({
  office: "senate",
  state: "PA",
  special: false,
  status: "scheduled",
  basis: "senate-class-3",
  dates: [{ kind: "general", date: "2028-11-07", source: "us-code-election-day" }],
  ...overrides,
});

describe("parseElectionYear", () => {
  it("accepts the years Electa covers and nothing else", () => {
    expect(parseElectionYear("2028")).toBe(2028);
    expect(parseElectionYear("2026")).toBe(2026);
    expect(parseElectionYear("2030")).toBeUndefined();
    expect(parseElectionYear("20281")).toBeUndefined();
  });
});

describe("contestTitle", () => {
  it("names each kind of contest plainly", () => {
    expect(contestTitle(contest({ senateClass: 3 }))).toBe("Pennsylvania Senate (class III)");
    expect(contestTitle(contest({ state: "TN", special: true, senateClass: 1 }))).toBe(
      "Tennessee Senate (special, class I)",
    );
    expect(contestTitle(contest({ office: "governor", state: "KY" }))).toBe("Kentucky governor");
    expect(contestTitle(contest({ office: "president", state: "US" }))).toBe("President");
  });

  it("numbers House districts with ordinals and names at-large seats", () => {
    expect(contestTitle(contest({ office: "house", state: "OH", district: 11 }))).toBe(
      "Ohio's 11th district",
    );
    expect(contestTitle(contest({ office: "house", state: "OH", district: 22 }))).toBe(
      "Ohio's 22nd district",
    );
    expect(contestTitle(contest({ office: "house", state: "WY", district: 0 }))).toBe(
      "Wyoming's at-large district",
    );
  });
});

describe("formatDay", () => {
  it("keeps the calendar day whatever the visitor's time zone", () => {
    expect(formatDay("2028-11-07")).toBe("Tuesday, November 7, 2028");
  });
});

describe("groupByOffice", () => {
  it("orders offices president, Senate, governor, House and drops empty ones", () => {
    const groups = groupByOffice(upcomingElection(2027).contests);
    expect(groups.map((group) => group.office)).toEqual(["senate", "governor"]);
    expect(groupByOffice(upcomingElection(2028).contests).map((g) => g.office)).toEqual([
      "president",
      "senate",
      "governor",
      "house",
    ]);
  });
});

describe("houseByState", () => {
  it("counts seats per state, sorted by state name", () => {
    const rows = houseByState(upcomingElection(2028).contests);
    expect(rows).toHaveLength(50);
    expect(rows[0]).toEqual({ state: "AL", name: "Alabama", seats: 7, atLarge: false });
    expect(rows.find((row) => row.state === "AK")).toMatchObject({ seats: 1, atLarge: true });
  });
});

describe("pastResultsHref", () => {
  it("links seats to their history and leaves the presidency out", () => {
    expect(pastResultsHref(contest({}))).toBe("/races/history/senate-PA");
    expect(pastResultsHref(contest({ office: "house", state: "WY", district: 0 }))).toBe(
      "/races/history/house-WY-AL",
    );
    expect(pastResultsHref(contest({ office: "president", state: "US" }))).toBeUndefined();
  });
});

describe("sourcesUsed", () => {
  it("names each source once, starting with the Election Day source", () => {
    const ids = sourcesUsed(upcomingElection(2028)).map((source) => source.id);
    expect(ids[0]).toBe("us-code-election-day");
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("census-apportionment-2020");
  });
});

describe("statusNote", () => {
  it("says an expected contest rests on a news report", () => {
    expect(statusNote(contest({ status: "expected", basis: "mpr-mn-senate-2027" }))).toBe(
      "Expected, as reported by MPR News; the state hasn't published it yet.",
    );
    expect(statusNote(contest({}))).toBeUndefined();
  });
});

describe("groupByOffice ordering", () => {
  it("sorts contests by state name, not postal code", () => {
    const [, senate] = groupByOffice(upcomingElection(2028).contests);
    expect(senate?.contests.slice(0, 2).map((c) => c.state)).toEqual(["AL", "AK"]);
  });
});

describe("splitShared", () => {
  it("lists the contests sharing one source and dates together and keeps the rest apart", () => {
    const [, senate] = groupByOffice(upcomingElection(2028).contests);
    const { shared, own } = splitShared(senate?.contests ?? []);
    expect(shared).toHaveLength(34);
    expect(own.map((c) => c.state)).toEqual(["TN"]);
  });

  it("keeps every contest on its own card when few share dates", () => {
    const { shared, own } = splitShared(upcomingElection(2027).contests);
    expect(shared).toEqual([]);
    expect(own).toHaveLength(4);
  });
});
