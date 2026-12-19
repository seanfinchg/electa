import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseDelimited, type Row } from "./delimited.ts";
import { housePartyOf, medslHouse } from "./medsl-house.ts";

// Trimmed rows of the real MEDSL House file (fixtures/medsl/README.md).
const fixture = parseDelimited(
  readFileSync(new URL("../../fixtures/medsl/house-trimmed.csv", import.meta.url), "utf8"),
  ",",
);

const house = medslHouse(fixture, 2006);
const find = (seat: string, year: number) =>
  house.find((entry) => entry.seat === seat && entry.election.year === year)?.election;
const names = (seat: string, year: number) =>
  find(seat, year)?.candidates.map((candidate) => candidate.name);

// Synthetic rows (not real candidates) for cases the fixture doesn't cover.
const row = (overrides: Partial<Row>): Row => ({
  year: "1984",
  state_po: "OK",
  district: "002",
  stage: "GEN",
  runoff: "FALSE",
  special: "FALSE",
  candidate: "CANDIDATE A",
  party: "DEMOCRAT",
  mode: "TOTAL",
  candidatevotes: "100",
  totalvotes: "200",
  ...overrides,
});

describe("medslHouse", () => {
  it("stops before the year the newer dataset takes over", () => {
    expect(find("MT-AL", 2006)).toBeUndefined();
    expect(house.every((entry) => entry.election.source === "medsl-house")).toBe(true);
  });

  it("numbers seats like the Cha–Kuriwaki–Snyder file, at-large when a state has one", () => {
    expect(find("MT-01", 1990)?.candidates[0]?.name).toBe("PAT WILLIAMS");
    expect(find("MT-02", 1990)?.candidates[0]?.name).toBe("RON MARLENEE");
    expect(find("MT-AL", 1992)?.candidates[0]?.name).toBe("PAT WILLIAMS");
    expect(find("FL-AL", 1976)).toBeUndefined();
    expect(find("FL-01", 1976)?.outcome).toBe("unopposed");
  });

  it("sums fusion lines before naming the winner", () => {
    const ny = find("NY-03", 1980);
    expect(ny?.outcome).toBe("won");
    expect(ny?.candidates[0]).toMatchObject({
      name: "GREGORY W CARMAN",
      party: "republican",
      votes: 87_952,
      won: true,
    });
    expect(ny?.candidates[1]).toMatchObject({ name: "JEROME A AMBRO JR", votes: 83_389 });
  });

  it("reads Minnesota's party names as the parties they are", () => {
    expect(find("MN-03", 1990)?.candidates[1]).toMatchObject({
      party: "democratic",
      label: "Democratic-Farmer-Labor",
    });
    expect(find("MN-03", 1992)?.candidates[0]).toMatchObject({
      name: "JIM RAMSTAD",
      party: "republican",
      label: "Independent-Republican",
      won: true,
    });
  });

  it("stores Texas's 1996 all-candidate rounds as the regular election, or their runoff", () => {
    const tx3 = find("TX-03", 1996);
    expect(tx3).toMatchObject({ outcome: "won", totalVotes: 195_026 });
    expect(tx3?.special).toBeUndefined();
    expect(tx3?.candidates[0]).toMatchObject({ name: "SAM JOHNSON", won: true });
    const tx8 = find("TX-08", 1996);
    expect(tx8).toMatchObject({ runoff: true, outcome: "won", totalVotes: 51_370 });
    expect(names("TX-08", 1996)).toEqual(["KEVIN BRADY", "GENE FONTENOT"]);
    expect(
      house.filter((entry) => entry.seat === "TX-08" && entry.election.year === 1996),
    ).toHaveLength(1);
  });

  it("replaces a first round with the runoff that decided it", () => {
    const la5 = find("LA-05", 2002);
    expect(la5).toMatchObject({ runoff: true, outcome: "won" });
    expect(la5?.candidates[0]).toMatchObject({ name: "RODNEY ALEXANDER", won: true });
  });

  it("names no count for Louisiana members elected in the open primary", () => {
    const la1 = find("LA-01", 1990);
    expect(la1?.outcome).toBe("primary-not-included");
    expect(la1?.totalVotes).toBeUndefined();
    expect(la1?.candidates).toEqual([
      { name: "BOB LIVINGSTON", party: "republican", label: "Republican", won: true },
    ]);
  });

  it("counts a plurality as a win in Louisiana before its open primary", () => {
    const la1 = find("LA-01", 1976);
    expect(la1?.outcome).toBe("won");
    expect(la1?.candidates[0]).toMatchObject({ name: "RICHARD A TONRY", won: true });
    expect(la1?.candidates[2]).toMatchObject({ party: "independent" });
  });

  it("shows no winner when a majority was needed and the runoff isn't in the file", () => {
    const rows = [
      row({ year: "1998", state_po: "LA", candidate: "CANDIDATE A", candidatevotes: "90" }),
      row({ year: "1998", state_po: "LA", candidate: "CANDIDATE B", candidatevotes: "80" }),
      row({ year: "1998", state_po: "LA", candidate: "CANDIDATE C", candidatevotes: "30" }),
    ];
    const [entry] = medslHouse(rows, 2006);
    expect(entry?.election.outcome).toBe("runoff-not-included");
    expect(entry?.election.candidates.some((candidate) => candidate.won === true)).toBe(false);
  });

  it("refuses votes split by mode rather than counting a candidate twice", () => {
    expect(() => medslHouse([row({ mode: "ABSENTEE" })], 2006)).toThrow(/split by mode/);
  });

  it("leaves out primaries other than Texas's 1996 rounds", () => {
    expect(medslHouse([row({ stage: "PRI", special: "TRUE" })], 2006)).toEqual([]);
  });
});

describe("housePartyOf", () => {
  it("maps only the major parties' own labels, and only no-party candidates to independent", () => {
    expect(housePartyOf("DEMOCRAT")).toBe("democratic");
    expect(housePartyOf("DEMOCRATIC-FARM-LABOR")).toBe("democratic");
    expect(housePartyOf("INDEPENDENT-REPUBLICAN")).toBe("republican");
    expect(housePartyOf("INDEPENDENT")).toBe("independent");
    expect(housePartyOf("NATIONAL DEMOCRAT")).toBe("other");
    expect(housePartyOf("PRO-DEMOCRACY REFORM")).toBe("other");
    expect(housePartyOf("AMERICAN INDEPENDENT")).toBe("other");
    expect(housePartyOf("")).toBe("other");
  });
});
