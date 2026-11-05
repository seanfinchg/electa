import { describe, expect, it } from "vitest";

import type { PastElection } from "../../src/lib/history/schema.ts";

import {
  byNewest,
  classForRegularYear,
  classForSpecial,
  combineLines,
  isCandidateName,
  listCandidates,
  titleCase,
  withSenateClasses,
  type CandidateLine,
} from "./common.ts";

const line = (overrides: Partial<CandidateLine>): CandidateLine => ({
  name: "A",
  party: "other",
  label: "Other",
  votes: 0,
  won: false,
  ...overrides,
});

describe("combineLines", () => {
  it("sums a fusion candidate's lines under the major-party label", () => {
    const combined = combineLines([
      line({ name: "D'AMATO", party: "other", label: "Conservative", votes: 275 }),
      line({ name: "D'AMATO", party: "republican", label: "Republican", votes: 2272 }),
      line({ name: "HOLTZMAN", party: "democratic", label: "Democrat", votes: 2618 }),
    ]);
    // Most votes first.
    expect(combined).toEqual([
      line({ name: "HOLTZMAN", party: "democratic", label: "Democrat", votes: 2618 }),
      line({ name: "D'AMATO", party: "republican", label: "Republican", votes: 2547 }),
    ]);
  });

  it("keeps a missing count missing", () => {
    expect(combineLines([line({ votes: undefined })])[0]?.votes).toBeUndefined();
  });
});

describe("listCandidates", () => {
  it("lists the top two, the winner and anyone over 1%, and sums the rest", () => {
    const listed = listCandidates(
      [
        line({ name: "A", votes: 600, won: true }),
        line({ name: "B", votes: 380 }),
        line({ name: "C", votes: 15 }),
        line({ name: "D", votes: 5 }),
      ],
      3,
      1003,
    );
    expect(listed.candidates.map((candidate) => candidate.name)).toEqual(["A", "B", "C"]);
    expect(listed.candidates[0]?.won).toBe(true);
    expect(listed.otherVotes).toBe(8);
  });

  it("leaves other votes out when there are none", () => {
    expect(listCandidates([line({ votes: 10 })], 0, 10)).not.toHaveProperty("otherVotes");
  });
});

describe("Senate classes", () => {
  it("follows the six-year cycle for regular elections", () => {
    expect(classForRegularYear(1976)).toBe(1);
    expect(classForRegularYear(2024)).toBe(1);
    expect(classForRegularYear(1978)).toBe(2);
    expect(classForRegularYear(2026)).toBe(2);
    expect(classForRegularYear(1980)).toBe(3);
    expect(classForRegularYear(2022)).toBe(3);
    expect(classForRegularYear(2021)).toBeUndefined();
  });

  it("gives a special the state's other class only when that year's regular race fixes it", () => {
    expect(classForSpecial(new Set([2, 3]), 2)).toBe(3);
    expect(classForSpecial(new Set([2, 3]), undefined)).toBeUndefined();
    expect(classForSpecial(new Set([2]), 2)).toBeUndefined();
  });
});

const election = (year: number, extra: Partial<PastElection> = {}): PastElection => ({
  year,
  candidates: [],
  outcome: "won",
  source: "medsl-senate",
  ...extra,
});

describe("withSenateClasses", () => {
  it("fills classes from the cycle and from the same year's regular race", () => {
    const filled = withSenateClasses([
      { seat: "GA", election: election(1978) },
      { seat: "GA", election: election(1980) },
      { seat: "GA", election: election(1980, { special: true }) },
      { seat: "GA", election: election(2000, { special: true }) },
      { seat: "GA", election: election(2020, { special: true, senateClass: 3 }) },
    ]);
    expect(filled.map((entry) => entry.election.senateClass)).toEqual([2, 3, 2, undefined, 3]);
  });
});

describe("helpers", () => {
  it("tells candidates from tallies that aren't one", () => {
    expect(isCandidateName("JON OSSOFF")).toBe(true);
    expect(isCandidateName("")).toBe(false);
    expect(isCandidateName("BLANK VOTE/SCATTERING")).toBe(false);
    expect(isCandidateName("None of these candidates")).toBe(false);
  });

  it("sorts newest first, regular before special", () => {
    const regular: PastElection = {
      year: 2020,
      candidates: [],
      outcome: "won",
      source: "cks-candidates",
    };
    const special: PastElection = { ...regular, special: true };
    const older = { ...regular, year: 2018 };
    expect([older, special, regular].toSorted(byNewest)).toEqual([regular, special, older]);
  });

  it("title-cases party labels", () => {
    expect(titleCase("DEMOCRATIC-FARMER-LABOR")).toBe("Democratic-Farmer-Labor");
    expect(titleCase("REPUBLICAN (NOT IDENTIFIED ON BALLOT)")).toBe(
      "Republican (Not Identified On Ballot)",
    );
  });
});
