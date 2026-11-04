import { describe, expect, it } from "vitest";

import { isMapOffice, legendItems, stateStyles } from "@/app/map/[office]/map-view.ts";
import type { Candidate, Race } from "@/lib/races/types.ts";

const winner: Candidate = {
  name: "B. Roe",
  party: "republican",
  partyLabel: "Republican",
  incumbent: false,
};
const indie: Candidate = {
  name: "C. Poe",
  party: "independent",
  partyLabel: "Independent",
  incumbent: false,
};

const race = (state: string, status: Race["status"]): Race => ({
  id: `2026-general-senate-${state}`,
  election: "2026-general",
  key: { office: "senate", state, special: false },
  name: state,
  candidates: [],
  status,
});

const races: Race[] = [
  race("TX", { kind: "called", call: { winner, caller: "Desk" } }),
  race("ME", { kind: "not-called" }),
  race("NE", { kind: "called", call: { winner: indie, caller: "Desk" } }),
];

describe("isMapOffice", () => {
  it("accepts the statewide offices only", () => {
    expect(isMapOffice("senate")).toBe(true);
    expect(isMapOffice("governor")).toBe(true);
    expect(isMapOffice("house")).toBe(false);
  });
});

describe("stateStyles", () => {
  const styles = stateStyles(races);

  it("styles every state, including ones with no race", () => {
    expect(Object.keys(styles)).toHaveLength(51);
    expect(styles["CA"]).toEqual({ tone: "no-race", label: "California: no race this year" });
  });

  it("colours called states and hatches uncalled ones", () => {
    expect(styles["TX"]?.tone).toBe("rep");
    expect(styles["NE"]?.tone).toBe("ind");
    expect(styles["ME"]).toMatchObject({ tone: "uncalled", pattern: "hatch" });
  });
});

describe("legendItems", () => {
  it("counts calls by party and shows independents only when there are some", () => {
    expect(legendItems(races)).toEqual([
      { tone: "dem", label: "Called: Democratic", count: 0 },
      { tone: "rep", label: "Called: Republican", count: 1 },
      { tone: "ind", label: "Called: independent or other", count: 1 },
      { tone: "uncalled", label: "Not yet called", count: 1, hatched: true },
      { tone: "no-race", label: "No race this year" },
    ]);
    expect(
      legendItems([races[0]].flatMap((r) => (r === undefined ? [] : [r]))).map((item) => item.tone),
    ).not.toContain("ind");
  });
});
