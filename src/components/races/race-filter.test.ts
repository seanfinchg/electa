import { describe, expect, it } from "vitest";

import { filterRaces } from "@/components/races/race-filter.ts";
import type { DetailCandidate, RaceDetail } from "@/lib/races/race-detail.ts";

const candidate = (name: string, percent: number): DetailCandidate => ({
  name,
  party: "other",
  partyLabel: "Other",
  incumbent: false,
  votes: percent * 10,
  percent,
  winner: false,
});

const race = (
  shapeId: string,
  statusKind: RaceDetail["statusKind"],
  shares: [number, number],
): RaceDetail => ({
  id: shapeId,
  shapeId,
  state: shapeId.slice(0, 2),
  title: `Race ${shapeId}`,
  historyHref: `/races/history/senate-${shapeId}`,
  statusKind,
  statusText: statusKind,
  candidates: [candidate(`${shapeId} lead`, shares[0]), candidate(`${shapeId} second`, shares[1])],
});

const races = [
  race("ME", "not-called", [50.1, 49.9]),
  race("MI", "not-called", [52, 46]),
  race("TX", "called", [58, 40]),
];

describe("filterRaces", () => {
  it("splits races by call status", () => {
    expect(filterRaces(races, "called", "").map((r) => r.shapeId)).toEqual(["TX"]);
    expect(filterRaces(races, "not-called", "").map((r) => r.shapeId)).toEqual(["ME", "MI"]);
  });

  it("puts the closest uncalled races first", () => {
    expect(filterRaces(races, "closest", "").map((r) => r.shapeId)).toEqual(["ME", "MI"]);
  });

  it("leaves runoffs out of the closest races", () => {
    const withRunoff = [...races, race("GA", "runoff", [49, 48])];
    expect(filterRaces(withRunoff, "closest", "").map((r) => r.shapeId)).toEqual(["ME", "MI"]);
  });

  it("lists equally close races by title", () => {
    const tied = [race("WI", "not-called", [50, 49]), race("AZ", "not-called", [50, 49])];
    expect(filterRaces(tied, "closest", "").map((r) => r.shapeId)).toEqual(["AZ", "WI"]);
  });

  it("searches titles, place codes and candidate names", () => {
    expect(filterRaces(races, "all", "tx").map((r) => r.shapeId)).toEqual(["TX"]);
    expect(filterRaces(races, "all", "MI second").map((r) => r.shapeId)).toEqual(["MI"]);
    expect(filterRaces(races, "all", "   ")).toHaveLength(3);
  });
});
