import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  chamberSummary,
  closestRaces,
  raceHref,
  uncountedRaces,
  type OfficeData,
} from "@/app/live/dashboard.ts";
import type { Candidate, Race } from "@/lib/races/types.ts";
import { mapAggregateRace, mapSeats } from "@/lib/sources/civicapi/map.ts";
import { CivicRaceSchema } from "@/lib/sources/civicapi/schema.ts";

// Trimmed real civicAPI responses from election night 2026 (fixtures/civicapi/README.md).
const fixture = (name: string, office: OfficeData["office"]): OfficeData => {
  const raw = CivicRaceSchema.parse(
    JSON.parse(
      readFileSync(new URL(`../../../fixtures/civicapi/${name}`, import.meta.url), "utf8"),
    ),
  );
  return {
    office,
    results: {
      races: mapAggregateRace(raw, { office, election: "2026-general" }),
      seats: mapSeats(raw),
    },
  };
};

const senate = fixture("race-87528-senate-trimmed.json", "senate");
const governor = fixture("race-87535-governor-trimmed.json", "governor");

const candidate = (name: string, votes: number, percent: number): Candidate => ({
  name,
  votes,
  percent,
  party: "other",
  partyLabel: "Other",
  incumbent: false,
});

const houseRace = (district: number, candidates: readonly Candidate[]): Race => ({
  id: `2026-general-house-PA-${district}`,
  election: "2026-general",
  key: { office: "house", state: "PA", district, special: false },
  name: `District ${district}`,
  candidates,
  status: { kind: "not-called" },
});

describe("raceHref", () => {
  it("links a race to its card on its office's map", () => {
    expect(raceHref(houseRace(7, []))).toBe("/map/house#race-PA-07");
  });
});

describe("chamberSummary", () => {
  it("reports the source's seats, what each party needs for a majority, and races called", () => {
    expect(chamberSummary(senate)).toMatchObject({
      title: "Senate",
      size: 100,
      majority: 51,
      standings: [
        { label: "Democrats", seats: 50, needed: 1 },
        { label: "Republicans", seats: 40, needed: 11 },
      ],
      racesCalled: 5,
      racesTotal: 8,
    });
  });

  it("says a majority is reached rather than a negative need", () => {
    const summary = chamberSummary({
      office: "house",
      results: { races: [], seats: [{ party: "republican", label: "Republicans", seats: 220 }] },
    });
    expect(summary.standings).toEqual([
      { party: "republican", label: "Republicans", seats: 220, needed: 0 },
    ]);
  });

  it("has no majority for governors", () => {
    const summary = chamberSummary(governor);
    expect(summary.majority).toBeUndefined();
    expect(summary.standings.every((standing) => standing.needed === undefined)).toBe(true);
  });

  it("lists Democrats before Republicans whatever order the source uses", () => {
    const summary = chamberSummary({
      office: "senate",
      results: {
        races: [],
        seats: [
          { party: "republican", label: "Republicans", seats: 53 },
          { party: "democratic", label: "Democrats", seats: 45 },
        ],
      },
    });
    expect(summary.standings.map((standing) => standing.label)).toEqual([
      "Democrats",
      "Republicans",
    ]);
  });
});

describe("closestRaces", () => {
  it("ranks uncalled races by the lead between the top two, smallest first", () => {
    const closest = closestRaces([senate, governor], 3);
    expect(closest.map((race) => race.detail.title)).toEqual(["Maine", "Nebraska", "Michigan"]);
    expect(closest[0]?.leadPoints).toBeCloseTo(0.38);
    expect(closest[0]?.leadVotes).toBe(1438);
    expect(closest[0]?.office).toBe("Senate");
  });

  it("never lists a called race", () => {
    const closest = closestRaces([senate], 50);
    expect(closest.map((race) => race.detail.statusKind)).toEqual(closest.map(() => "not-called"));
  });

  it("breaks ties by race name", () => {
    const tied = [candidate("A", 50, 50), candidate("B", 50, 50)];
    const closest = closestRaces(
      [
        {
          office: "house",
          results: { races: [houseRace(9, tied), houseRace(1, tied)], seats: [] },
        },
      ],
      5,
    );
    expect(closest.map((race) => race.detail.title)).toEqual(["District 1", "District 9"]);
  });
});

describe("uncountedRaces", () => {
  it("counts uncalled races with no votes yet", () => {
    const empty = houseRace(3, [candidate("A", 0, 0), candidate("B", 0, 0)]);
    expect(
      uncountedRaces([{ office: "house", results: { races: [empty], seats: [] } }, senate]),
    ).toBe(1);
  });
});
