import { describe, expect, it } from "vitest";

import type { PastElection } from "@/lib/history/schema.ts";
import {
  historyHref,
  linesCensus,
  parseSeatSlug,
  seatSections,
  seatTitle,
  toPastResult,
  type PastResult,
} from "@/lib/history/seat.ts";

const stored: PastElection = {
  year: 2024,
  senateClass: 1,
  totalVotes: 1000,
  otherVotes: 20,
  candidates: [
    { name: "JANE DOE", party: "democratic", label: "Democratic", votes: 500, won: true },
    { name: "JOHN ROE", party: "republican", label: "Republican", votes: 480 },
  ],
  outcome: "won",
  source: "cks-candidates",
};

const result = (overrides: Partial<PastResult>): PastResult => ({
  ...toPastResult(stored),
  ...overrides,
});

const { senateClass: _senateClass, ...unclassed } = toPastResult(stored);

describe("parseSeatSlug", () => {
  it("reads statewide and House seats", () => {
    expect(parseSeatSlug("senate-PA")).toEqual({ office: "senate", state: "PA", seat: "PA" });
    expect(parseSeatSlug("governor-AK")).toEqual({ office: "governor", state: "AK", seat: "AK" });
    expect(parseSeatSlug("house-PA-07")).toEqual({ office: "house", state: "PA", seat: "PA-07" });
    expect(parseSeatSlug("house-WY-AL")?.seat).toBe("WY-AL");
  });

  it("rejects unknown states, offices and malformed seats", () => {
    expect(parseSeatSlug("senate-XX")).toBeUndefined();
    expect(parseSeatSlug("mayor-PA")).toBeUndefined();
    expect(parseSeatSlug("house-PA")).toBeUndefined();
    expect(parseSeatSlug("senate-PA-07")).toBeUndefined();
    expect(parseSeatSlug("house-PA-7")).toBeUndefined();
  });
});

describe("historyHref", () => {
  it("links a live race to its seat's history", () => {
    expect(historyHref({ office: "house", state: "PA", district: 7, special: false })).toBe(
      "/races/history/house-PA-07",
    );
    expect(historyHref({ office: "house", state: "WY", district: 0, special: false })).toBe(
      "/races/history/house-WY-AL",
    );
    expect(historyHref({ office: "senate", state: "OH", special: true })).toBe(
      "/races/history/senate-OH",
    );
  });
});

describe("seatTitle", () => {
  it("names the seat in words", () => {
    expect(seatTitle({ office: "house", state: "PA", seat: "PA-07" })).toBe(
      "Pennsylvania's 7th congressional district",
    );
    expect(seatTitle({ office: "house", state: "NY", seat: "NY-22" })).toBe(
      "New York's 22nd congressional district",
    );
    expect(seatTitle({ office: "house", state: "WY", seat: "WY-AL" })).toBe(
      "Wyoming's at-large House seat",
    );
    expect(seatTitle({ office: "governor", state: "AK", seat: "AK" })).toBe("Governor of Alaska");
  });
});

describe("toPastResult", () => {
  it("derives shares and the winner's margin from the votes", () => {
    const past = toPastResult(stored);
    expect(past.candidates[0]).toMatchObject({ name: "Jane Doe", share: 50, winner: true });
    expect(past.outcome).toMatchObject({ kind: "won", marginPoints: 2 });
  });

  it("leaves the margin out when a count is missing", () => {
    const { totalVotes: _totalVotes, ...uncounted } = stored;
    const past = toPastResult({
      ...uncounted,
      candidates: stored.candidates.map(({ votes: _votes, ...candidate }) => candidate),
    });
    expect(past.candidates[0]?.share).toBeUndefined();
    expect(past.outcome).not.toHaveProperty("marginPoints");
  });

  it("keeps the source's outcome when there is no winner", () => {
    expect(toPastResult({ ...stored, outcome: "runoff-not-included" }).outcome.kind).toBe(
      "runoff-not-included",
    );
    expect(
      toPastResult({
        ...stored,
        outcome: "no-winner",
        candidates: stored.candidates.map(({ won: _won, ...candidate }) => candidate),
      }).outcome.kind,
    ).toBe("no-winner");
  });

  it("marks a lone candidate unopposed", () => {
    const [winner] = stored.candidates;
    const past = toPastResult({
      ...stored,
      outcome: "unopposed",
      candidates: winner === undefined ? [] : [winner],
    });
    expect(past.outcome.kind).toBe("unopposed");
  });
});

describe("linesCensus", () => {
  it("puts regular elections on the lines drawn after the last census", () => {
    expect(linesCensus({ year: 2010, special: false })).toBe(2000);
    expect(linesCensus({ year: 2012, special: false })).toBe(2010);
    expect(linesCensus({ year: 2020, special: false })).toBe(2010);
    expect(linesCensus({ year: 2022, special: false })).toBe(2020);
  });

  it("puts a special on the lines of the regular election before it", () => {
    expect(linesCensus({ year: 2012, special: true })).toBe(2000);
    expect(linesCensus({ year: 2013, special: true })).toBe(2010);
    expect(linesCensus({ year: 2022, special: true })).toBe(2010);
    expect(linesCensus({ year: 2023, special: true })).toBe(2020);
  });
});

describe("seatSections", () => {
  it("splits a House seat at each census's new lines, newest first", () => {
    const sections = seatSections("house", [
      result({ year: 2022 }),
      result({ year: 2020 }),
      result({ year: 2013, special: true }),
      result({ year: 2012, special: true }),
      result({ year: 2010 }),
    ]);
    expect(sections.map((section) => section.id)).toEqual([
      "lines-2020",
      "lines-2010",
      "lines-2000",
    ]);
    expect(sections[1]?.note).toBe("Elections 2013–2020");
    expect(sections[2]?.results.map((past) => past.year)).toEqual([2012, 2010]);
  });

  it("lists each Senate class apart, and specials without a class last", () => {
    const sections = seatSections("senate", [
      result({ year: 2024, senateClass: 1 }),
      result({ year: 2022, senateClass: 3 }),
      { ...unclassed, year: 1990, special: true },
    ]);
    expect(sections.map((section) => section.id)).toEqual([
      "class-1",
      "class-3",
      "class-not-recorded",
    ]);
  });

  it("keeps a governorship in one list", () => {
    expect(seatSections("governor", [result({ year: 2022 })])).toHaveLength(1);
    expect(seatSections("governor", [])).toEqual([]);
  });
});
