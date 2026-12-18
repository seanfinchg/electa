import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { cksElections, firstNameFirst, linesYear } from "./cks.ts";
import { parseDelimited } from "./delimited.ts";

// Trimmed rows of the real Cha–Kuriwaki–Snyder file (fixtures/cks/README.md).
const rows = parseDelimited(
  readFileSync(new URL("../../fixtures/cks/candidates-trimmed.tab", import.meta.url), "utf8"),
  "\t",
);

describe("cksElections", () => {
  const house = cksElections(rows, "H");
  const seat = (id: string, year: number) =>
    house.find((entry) => entry.seat === id && entry.election.year === year)?.election;

  it("numbers districts, and calls a state's only seat at-large", () => {
    expect(seat("MT-AL", 2020)?.candidates[0]?.name).toBe("MATTHEW M. (MATT) ROSENDALE, SR.");
    expect(seat("MT-01", 2022)?.candidates[0]?.name).toBe("RYAN K. ZINKE");
    expect(seat("MT-02", 2022)?.candidates[0]?.won).toBe(true);
  });

  it("takes the winner from the source, not the vote count", () => {
    // Maine's 2nd, 2018: decided by ranked-choice tabulation.
    const maine = seat("ME-02", 2018);
    expect(maine?.candidates.find((candidate) => candidate.won)?.name).toBe("JARED FORREST GOLDEN");
  });

  it("shows no winner where the source records none", () => {
    // North Carolina's 9th, 2018: the result was never certified.
    const carolina = seat("NC-09", 2018);
    expect(carolina?.outcome).toBe("no-winner");
    expect(carolina?.candidates.some((candidate) => candidate.won)).toBe(false);
  });

  it("flags specials", () => {
    expect(seat("MT-AL", 2017)?.special).toBe(true);
  });

  it("numbers an odd-year special by the district it fills", () => {
    // South Carolina's 1st, 2013: no regular House election that year.
    const special = seat("SC-01", 2013);
    expect(special?.special).toBe(true);
    expect(special?.candidates[0]?.name).toBe("MARSHALL CLEMENT (MARK) SANFORD, JR.");
    expect(house.some((entry) => entry.seat === "SC-AL")).toBe(false);
  });

  it("keeps Senate classes and runoffs", () => {
    const senate = cksElections(rows, "S");
    const special = senate.find((entry) => entry.election.special === true)?.election;
    expect(special).toMatchObject({ year: 2020, senateClass: 3, runoff: true, outcome: "won" });
    expect(special?.candidates[0]?.name).toBe("RAPHAEL GAMALIEL WARNOCK");
    const regular = senate.find((entry) => entry.election.special !== true)?.election;
    expect(regular?.senateClass).toBe(2);
  });

  it("maps governors by state with party labels", () => {
    const [alaska] = cksElections(rows, "G");
    expect(alaska?.seat).toBe("AK");
    expect(alaska?.election.candidates[0]).toMatchObject({
      name: "SARAH H. PALIN",
      party: "republican",
      label: "Republican",
      won: true,
    });
    expect(alaska?.election.candidates[2]).toMatchObject({ party: "independent" });
  });
});

describe("linesYear", () => {
  it("gives a regular election its own year", () => {
    expect(linesYear(2012, false)).toBe(2012);
  });

  it("gives a special the lines of the regular election before it", () => {
    expect(linesYear(2013, true)).toBe(2012);
    expect(linesYear(2012, true)).toBe(2010);
  });
});

describe("firstNameFirst", () => {
  it("reorders 'LAST, FIRST' and keeps suffixes", () => {
    expect(firstNameFirst("KNOWLES, TONY")).toBe("TONY KNOWLES");
    expect(firstNameFirst("DONOVAN, CHUCK, JR.")).toBe("CHUCK DONOVAN, JR.");
    expect(firstNameFirst("CHER")).toBe("CHER");
  });
});
