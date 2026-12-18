import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  CIVIC_CALLER,
  mapAggregateRace,
  mapSeats,
  parseRegionKey,
} from "@/lib/sources/civicapi/map.ts";
import { CivicRaceSchema } from "@/lib/sources/civicapi/schema.ts";

// Trimmed real responses recorded on election night 2026 (see fixtures/civicapi/README.md).
const fixture = (name: string) =>
  CivicRaceSchema.parse(
    JSON.parse(
      readFileSync(new URL(`../../../../fixtures/civicapi/${name}`, import.meta.url), "utf8"),
    ),
  );

describe("parseRegionKey", () => {
  it("reads states, districts and at-large seats", () => {
    expect(parseRegionKey("pa")).toEqual({ state: "PA" });
    expect(parseRegionKey("pa-07")).toEqual({ state: "PA", district: 7 });
    expect(parseRegionKey("wy-al")).toEqual({ state: "WY", district: 0 });
  });

  it("rejects keys that aren't a state or district", () => {
    expect(parseRegionKey("us")).toBeUndefined();
    expect(parseRegionKey("pa-county-1")).toBeUndefined();
  });
});

describe("mapAggregateRace on the Senate fixture", () => {
  const races = mapAggregateRace(fixture("race-87528-senate-trimmed.json"), {
    office: "senate",
    election: "2026-general",
  });

  it("makes one race per state, with Florida and Ohio as specials", () => {
    expect(races.map((race) => race.id)).toEqual([
      "2026-general-senate-FL-special",
      "2026-general-senate-GA",
      "2026-general-senate-ME",
      "2026-general-senate-MI",
      "2026-general-senate-NC",
      "2026-general-senate-NE",
      "2026-general-senate-OH-special",
      "2026-general-senate-TX",
    ]);
  });

  it("reports a flagged winner as a call by civicAPI's desk", () => {
    const georgia = races.find((race) => race.key.state === "GA");
    expect(georgia?.status).toMatchObject({
      kind: "called",
      call: { caller: CIVIC_CALLER, winner: { name: "Jon Ossoff", party: "democratic" } },
    });
  });

  it("leaves races without a flagged winner uncalled, and tidies names", () => {
    const nebraska = races.find((race) => race.key.state === "NE");
    expect(nebraska?.status).toEqual({ kind: "not-called" });
    expect(nebraska?.candidates.map((candidate) => candidate.name)).toContain("Dan Osborn");
    expect(nebraska?.candidates[0]?.party).toBe("independent");
  });

  it("sorts candidates by votes reported", () => {
    for (const race of races) {
      const votes = race.candidates.map((candidate) => candidate.votes ?? 0);
      expect(votes).toEqual(votes.toSorted((a, b) => b - a));
    }
  });
});

const tied = (winnerFlags: { advanced?: boolean }) =>
  CivicRaceSchema.parse({
    election_name: "Synthetic",
    election_date: "2026-11-03",
    last_updated: "2026-11-04T05:00:00Z",
    region_results: {
      pa: {
        name: "Pennsylvania",
        candidates: [
          { name: "Zed Roe", party: "Republican", votes: 100, ...winnerFlags },
          { name: "Amy Doe", party: "Democratic", votes: 100, ...winnerFlags },
        ],
      },
    },
  });

describe("mapAggregateRace with tied candidates", () => {
  it("lists candidates with the same count alphabetically, not in source order", () => {
    const [race] = mapAggregateRace(tied({}), { office: "senate", election: "2026-general" });
    expect(race?.candidates.map((candidate) => candidate.name)).toEqual(["Amy Doe", "Zed Roe"]);
  });

  it("lists runoff candidates in the same order", () => {
    const [race] = mapAggregateRace(tied({ advanced: true }), {
      office: "senate",
      election: "2026-general",
    });
    expect(race?.status.kind === "runoff" && race.status.between.map((c) => c.name)).toEqual([
      "Amy Doe",
      "Zed Roe",
    ]);
  });
});

describe("mapAggregateRace on the House fixture", () => {
  const races = mapAggregateRace(fixture("race-87524-house-trimmed.json"), {
    office: "house",
    election: "2026-general",
  });

  it("makes one race per district, at-large seats included", () => {
    expect(races.map((race) => race.id)).toContain("2026-general-house-WY-AL");
    expect(races.map((race) => race.id)).toContain("2026-general-house-PA-07");
    expect(races.every((race) => race.key.district !== undefined && !race.key.special)).toBe(true);
  });

  it("ignores statewide keys when mapping House districts", () => {
    const senateShaped = fixture("race-87528-senate-trimmed.json");
    expect(mapAggregateRace(senateShaped, { office: "house", election: "2026-general" })).toEqual(
      [],
    );
  });
});

describe("mapAggregateRace on the governor fixture", () => {
  const races = mapAggregateRace(fixture("race-87535-governor-trimmed.json"), {
    office: "governor",
    election: "2026-general",
  });

  it("makes one statewide race per state, never a special", () => {
    expect(races.map((race) => race.id)).toEqual([
      "2026-general-governor-AZ",
      "2026-general-governor-GA",
      "2026-general-governor-NH",
      "2026-general-governor-NY",
      "2026-general-governor-PA",
      "2026-general-governor-VT",
      "2026-general-governor-WI",
    ]);
    expect(races.every((race) => !race.key.special)).toBe(true);
  });

  it("calls a race only when the desk flagged a winner", () => {
    const arizona = races.find((race) => race.key.state === "AZ");
    const vermont = races.find((race) => race.key.state === "VT");
    expect(arizona?.status).toMatchObject({
      kind: "called",
      call: { caller: CIVIC_CALLER, winner: { name: "Katie Hobbs" } },
    });
    expect(vermont?.status).toEqual({ kind: "not-called" });
  });
});

describe("mapSeats", () => {
  it("keeps the parties that hold seats, with their party", () => {
    expect(mapSeats(fixture("race-87528-senate-trimmed.json"))).toEqual([
      { party: "democratic", label: "Democrats", seats: 50 },
      { party: "republican", label: "Republicans", seats: 40 },
    ]);
  });

  it("reads governors' offices held from the governor aggregate", () => {
    expect(mapSeats(fixture("race-87535-governor-trimmed.json"))).toEqual([
      { party: "democratic", label: "Democrats", seats: 24 },
      { party: "republican", label: "Republicans", seats: 13 },
    ]);
  });
});

const withPennsylvania = (pennsylvania: unknown) => ({
  election_name: "Synthetic",
  election_date: "2026-11-03",
  last_updated: "2026-11-04T05:00:00Z",
  region_results: {
    oh: { name: "Ohio", candidates: [{ name: "A. Doe", party: "Democratic", votes: 10 }] },
    pa: pennsylvania,
  },
});

describe("CivicRaceSchema with a malformed region", () => {
  it("skips and names the bad region, and still maps every other race", () => {
    const parsed = CivicRaceSchema.parse(
      withPennsylvania({
        name: "Pennsylvania",
        candidates: [{ name: "B", party: "Other", percent: 150 }],
      }),
    );
    expect(parsed.skippedRegions).toEqual(["pa"]);
    const races = mapAggregateRace(parsed, { office: "senate", election: "2026-general" });
    expect(races.map((race) => race.key.state)).toEqual(["OH"]);
  });

  it("skips nothing when every region is well formed", () => {
    const parsed = CivicRaceSchema.parse(
      withPennsylvania({ name: "Pennsylvania", candidates: [] }),
    );
    expect(parsed.skippedRegions).toEqual([]);
  });
});
