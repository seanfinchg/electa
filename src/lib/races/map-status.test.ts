import { describe, expect, it } from "vitest";

import { stateMapStyle, tallyCalls } from "@/lib/races/map-status.ts";
import type { Candidate, Race, RaceStatus } from "@/lib/races/types.ts";

const dem: Candidate = {
  name: "A. Doe",
  party: "democratic",
  partyLabel: "Democratic",
  incumbent: false,
};
const rep: Candidate = {
  name: "B. Roe",
  party: "republican",
  partyLabel: "Republican",
  incumbent: true,
};

const race = (status: RaceStatus, special = false): Race => ({
  id: "x",
  election: "2026-general",
  key: { office: "senate", state: "PA", special },
  name: "Pennsylvania",
  candidates: [dem, rep],
  status,
});
const called = (winner: Candidate) =>
  race({ kind: "called", call: { winner, caller: "Test Desk", calledAt: "2026-11-04T03:00:00Z" } });

describe("stateMapStyle", () => {
  it("marks states with no race", () => {
    expect(stateMapStyle("Pennsylvania", [])).toEqual({
      tone: "no-race",
      label: "Pennsylvania: no race this year",
    });
  });

  it("hatches a race that isn't called yet", () => {
    expect(stateMapStyle("Pennsylvania", [race({ kind: "not-called" })])).toEqual({
      tone: "uncalled",
      pattern: "hatch",
      label: "Pennsylvania. Senate: not yet called",
    });
  });

  it("colours a called race by the winner's party and names the caller", () => {
    expect(stateMapStyle("Pennsylvania", [called(rep)])).toEqual({
      tone: "rep",
      label: "Pennsylvania. Senate: B. Roe (Republican) won, called by Test Desk",
    });
  });

  it("keeps a state hatched while any of its races is undecided", () => {
    const style = stateMapStyle("Ohio", [called(dem), race({ kind: "not-called" }, true)]);
    expect(style.tone).toBe("uncalled");
    expect(style.label).toContain("Senate special: not yet called");
  });

  it("labels a split result instead of picking a colour", () => {
    const style = stateMapStyle("Ohio", [
      called(dem),
      { ...called(rep), key: { office: "senate", state: "OH", special: true } },
    ]);
    expect(style).toMatchObject({ tone: "uncalled", pattern: "hatch" });
    expect(style.label.endsWith("Split result")).toBe(true);
  });

  it("treats a runoff as undecided", () => {
    const style = stateMapStyle("Georgia", [
      race({ kind: "runoff", between: [dem, rep], caller: "Test Desk" }),
    ]);
    expect(style).toMatchObject({
      tone: "uncalled",
      label: "Georgia. Senate: headed to a runoff, per Test Desk",
    });
  });
});

describe("tallyCalls", () => {
  it("counts called races by party, and undecided ones", () => {
    expect(
      tallyCalls([
        called(dem),
        called(rep),
        called(rep),
        race({ kind: "not-called" }),
        race({ kind: "runoff", between: [], caller: "X" }),
      ]),
    ).toEqual({
      called: { democratic: 1, republican: 2, independent: 0, other: 0 },
      notCalled: 1,
      runoff: 1,
    });
  });
});
