import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  countedVotes,
  leadOf,
  remainingVotes,
  resultsDepth,
  resultStage,
  roundToSignificant,
} from "@/lib/races/results-depth.ts";
import type { Candidate, Race } from "@/lib/races/types.ts";
import { mapAggregateRace } from "@/lib/sources/civicapi/map.ts";
import { CivicRaceSchema } from "@/lib/sources/civicapi/schema.ts";

const candidate = (name: string, votes?: number, percent?: number): Candidate => ({
  name,
  party: "other",
  partyLabel: "Other",
  incumbent: false,
  ...(votes === undefined ? {} : { votes }),
  ...(percent === undefined ? {} : { percent }),
});

// Trimmed real civicAPI Senate aggregate from election night 2026 (fixtures/civicapi/README.md).
const senate = mapAggregateRace(
  CivicRaceSchema.parse(
    JSON.parse(
      readFileSync(
        new URL("../../../fixtures/civicapi/race-87528-senate-trimmed.json", import.meta.url),
        "utf8",
      ),
    ),
  ),
  { office: "senate", election: "2026-general" },
);

const raceIn = (races: readonly Race[], state: string): Race => {
  const race = races.find((entry) => entry.key.state === state);
  if (race === undefined) throw new Error(`No ${state} race in the fixture`);
  return race;
};

describe("roundToSignificant", () => {
  it("keeps two significant figures", () => {
    expect(roundToSignificant(1_234_567)).toBe(1_200_000);
    expect(roundToSignificant(48_213)).toBe(48_000);
    expect(roundToSignificant(7)).toBe(7);
    expect(roundToSignificant(0)).toBe(0);
  });
});

describe("countedVotes", () => {
  it("adds every candidate's votes", () => {
    expect(countedVotes([candidate("A", 10), candidate("B", 5)])).toBe(15);
  });

  it("is missing when any candidate has no count", () => {
    expect(countedVotes([candidate("A", 10), candidate("B")])).toBeUndefined();
  });

  it("is missing when there are no candidates", () => {
    expect(countedVotes([])).toBeUndefined();
  });
});

describe("remainingVotes", () => {
  it("scales the count by the share of the expected vote counted", () => {
    expect(remainingVotes(750_000, 75)).toEqual({
      kind: "estimated",
      remaining: 250_000,
      expectedTotal: 1_000_000,
    });
  });

  it("rounds the estimate so it isn't read as exact", () => {
    expect(remainingVotes(123_456, 61.3)).toEqual({
      kind: "estimated",
      remaining: 78_000,
      expectedTotal: 200_000,
    });
  });

  it("reports nothing left when the source says all the expected vote is in", () => {
    expect(remainingVotes(1000, 100)).toEqual({ kind: "none-expected" });
  });

  it("estimates nothing without the source's share or any votes", () => {
    expect(remainingVotes(1000)).toEqual({ kind: "unknown" });
    expect(remainingVotes(undefined, 40)).toEqual({ kind: "unknown" });
    expect(remainingVotes(0, 0)).toEqual({ kind: "unknown" });
    expect(remainingVotes(0, 12)).toEqual({ kind: "unknown" });
  });
});

describe("leadOf", () => {
  it("compares the top two by votes", () => {
    const lead = leadOf([candidate("B", 400, 40), candidate("A", 500, 50), candidate("C", 100)]);
    expect(lead?.leader.name).toBe("A");
    expect(lead?.runnerUp.name).toBe("B");
    expect(lead?.votes).toBe(100);
    expect(lead?.points).toBe(10);
  });

  it("breaks a tie for the lead alphabetically, whatever the input order", () => {
    const lead = leadOf([candidate("Zed", 100, 50), candidate("Amy", 100, 50)]);
    expect(lead?.leader.name).toBe("Amy");
  });

  it("has no lead before anyone has a vote", () => {
    expect(leadOf([candidate("A", 0, 0), candidate("B", 0, 0)])).toBeUndefined();
    expect(leadOf([candidate("A", 10, 100)])).toBeUndefined();
  });

  it("leaves points out when the source gives no shares", () => {
    const lead = leadOf([candidate("A", 10), candidate("B", 7)]);
    expect(lead?.votes).toBe(3);
    expect(lead?.points).toBeUndefined();
  });
});

describe("resultsDepth", () => {
  it("works out the count of a real race", () => {
    const georgia = raceIn(senate, "GA");
    const depth = resultsDepth(georgia);
    const sum = georgia.candidates.reduce((total, entry) => total + (entry.votes ?? 0), 0);
    expect(depth.counted).toBe(sum);
    expect(depth.percentExpected).toBe(georgia.percentReporting);
    expect(depth.lead?.leader.name).toBe(georgia.candidates[0]?.name);
  });
});

describe("resultStage", () => {
  it("names the projection and its caller, and says the counts aren't certified", () => {
    const florida = raceIn(senate, "FL");
    expect(resultStage(florida)).toBe(
      "Projected winner: Ashley Moody, called by civicAPI decision desk. The votes are reported counts, not certified results.",
    );
  });

  it("says when no projection has been made", () => {
    const race: Race = { ...raceIn(senate, "FL"), status: { kind: "not-called" } };
    expect(resultStage(race)).toMatch(/^No projection yet\./);
  });
});
