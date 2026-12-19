import { describe, expect, it } from "vitest";

import { ciftciGovernors, sourceUse, type CiftciContest } from "./ciftci-governor.ts";

// Synthetic contests (not real candidates or counts) in the snapshot's shape.
type Row = CiftciContest["rows"][number];
const row = (overrides: Partial<Row>): Row => ({
  name: "Candidate A",
  candidate: true,
  party: "Democratic",
  independent: false,
  writeIn: false,
  votes: 600,
  elected: false,
  advanced: false,
  ...overrides,
});

const contest = (overrides: Partial<CiftciContest>): CiftciContest => ({
  state: "OK",
  path: "us/ok/1990-11-06-general/governor",
  date: "1990-11-06",
  totalVotes: 1000,
  source: {
    publisher: "State Election Board",
    title: "Results",
    url: null,
    licence: "Public record",
  },
  rows: [
    row({ name: "Candidate A", votes: 600, elected: true }),
    row({ name: "Candidate B", party: "Republican", votes: 380 }),
    row({ name: "Write-ins", candidate: false, party: null, writeIn: true, votes: 20 }),
  ],
  ...overrides,
});

const build = (contests: CiftciContest[], beforeYear = 2006) =>
  ciftciGovernors({ archive: "test", recorded: "2026-12-19", contests }, beforeYear);

describe("ciftciGovernors", () => {
  it("keeps the archive's winner and pools tallies into other votes", () => {
    const [entry] = build([contest({})]).elections;
    expect(entry?.seat).toBe("OK");
    expect(entry?.election).toMatchObject({
      year: 1990,
      totalVotes: 1000,
      otherVotes: 20,
      outcome: "won",
      source: "ciftci",
    });
    expect(entry?.election.candidates.map((candidate) => [candidate.name, candidate.won])).toEqual([
      ["Candidate A", true],
      ["Candidate B", undefined],
    ]);
  });

  it("credits each race's own source, falling back to the archive's page", () => {
    const [named] = build([
      contest({
        source: {
          publisher: "State Election Board",
          title: "Results",
          url: "https://example.org/results",
          licence: "Public record",
        },
      }),
    ]).elections;
    expect(named?.election).toMatchObject({
      sourceName: "State Election Board",
      sourceUrl: "https://example.org/results",
    });
    const [unlinked] = build([contest({})]).elections;
    expect(unlinked?.election.sourceUrl).toBe(
      "https://electionsarchive.com/us/ok/1990-11-06-general/governor",
    );
  });

  it("stops before the year the newer dataset takes over", () => {
    expect(build([contest({ date: "2006-11-07" })]).elections).toEqual([]);
  });

  it("files Wikipedia-sourced totals apart and links the article", () => {
    const url = "https://en.wikipedia.org/wiki/Example";
    const [entry] = build([
      contest({
        source: { publisher: "Wikipedia", title: "Example", url, licence: "CC BY-SA 4.0" },
      }),
    ]).elections;
    expect(entry?.election.source).toBe("ciftci-wikipedia");
    expect(entry?.election.sourceUrl).toBe(url);
  });

  it("leaves out contests whose source hasn't given permission", () => {
    const pending = "Pending: redistribution permission requested";
    const result = build([
      contest({ source: { publisher: "P", title: "T", url: null, licence: pending } }),
    ]);
    expect(result.elections).toEqual([]);
    expect(result.skipped[0]?.reason).toContain("permission pending");
  });

  it("marks a Louisiana first round with no majority as going to a runoff", () => {
    const [entry] = build([
      contest({
        state: "LA",
        path: "us/la/1979-10-27-general/governor",
        date: "1979-10-27",
        rows: [
          row({ name: "Candidate A", votes: 400 }),
          row({ name: "Candidate B", party: "Republican", votes: 350 }),
          row({ name: "Candidate C", votes: 250 }),
        ],
      }),
    ]).elections;
    expect(entry?.election.outcome).toBe("runoff-not-included");
    expect(entry?.election.candidates.some((candidate) => candidate.won)).toBe(false);
  });

  it("treats a round the archive marks as advancing as a first round anywhere", () => {
    const [entry] = build([
      contest({
        rows: [
          row({ name: "Candidate A", votes: 450, advanced: true }),
          row({ name: "Candidate B", party: "Republican", votes: 400, advanced: true }),
        ],
      }),
    ]).elections;
    expect(entry?.election.outcome).toBe("runoff-not-included");
  });

  it("maps parties by exact name, independents included", () => {
    const [entry] = build([
      contest({
        rows: [
          row({ name: "Candidate A", party: "Democratic-Farmer-Labor", votes: 500, elected: true }),
          row({ name: "Candidate B", party: "Independent-Republican", votes: 300 }),
          row({ name: "Candidate C", party: null, independent: true, votes: 150 }),
          row({ name: "Candidate D", party: "Independent Democrat Party", votes: 50 }),
        ],
      }),
    ]).elections;
    expect(
      entry?.election.candidates.map((candidate) => [candidate.party, candidate.label]),
    ).toEqual([
      ["democratic", "Democratic-Farmer-Labor"],
      ["republican", "Independent-Republican"],
      ["independent", "Independent"],
      ["other", "Independent Democrat Party"],
    ]);
  });

  it("marks a recall's replacement vote as a special election", () => {
    const [entry] = build([
      contest({ path: "us/ok/2003-10-07-recall/governor", date: "2003-10-07" }),
    ]).elections;
    expect(entry?.election.special).toBe(true);
  });

  it("gives a plurality state's top vote-getter the win when the source records none", () => {
    const rows = [
      row({ name: "Candidate A", votes: 480 }),
      row({ name: "Candidate B", party: "Republican", votes: 450 }),
    ];
    const [plurality] = build([contest({ state: "NH", rows })]).elections;
    expect(plurality?.election.outcome).toBe("won");
    expect(plurality?.election.candidates[0]?.won).toBe(true);
    const [majority] = build([contest({ state: "VT", rows })]).elections;
    expect(majority?.election.outcome).toBe("no-winner");
  });

  it("marks a lone candidate as unopposed", () => {
    const [entry] = build([
      contest({ rows: [row({ votes: 900, elected: true })], totalVotes: 900 }),
    ]).elections;
    expect(entry?.election.outcome).toBe("unopposed");
  });
});

describe("sourceUse", () => {
  it("keeps public records and attribution licences", () => {
    expect(sourceUse("Public record")).toEqual({ use: true, source: "ciftci" });
    expect(sourceUse("CC BY 3.0")).toEqual({ use: true, source: "ciftci" });
  });

  it("refuses non-commercial or no-derivatives terms", () => {
    expect(sourceUse("CC BY-NC-ND 4.0").use).toBe(false);
  });
});
