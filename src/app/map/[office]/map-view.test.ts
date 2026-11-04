import { describe, expect, it } from "vitest";

import {
  detailsByShape,
  isMapOffice,
  legendItems,
  shapeStyles,
  stateList,
} from "@/app/map/[office]/map-view.ts";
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

const senate = (state: string, status: Race["status"]): Race => ({
  id: `2026-general-senate-${state}`,
  election: "2026-general",
  key: { office: "senate", state, special: false },
  name: state,
  candidates: [],
  status,
});

const races: Race[] = [
  senate("TX", { kind: "called", call: { winner, caller: "Desk" } }),
  senate("ME", { kind: "not-called" }),
  senate("NE", { kind: "called", call: { winner: indie, caller: "Desk" } }),
];

describe("isMapOffice", () => {
  it("accepts House, Senate and Governor only", () => {
    expect(["house", "senate", "governor", "mayor"].map(isMapOffice)).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });
});

describe("shapeStyles", () => {
  const styles = shapeStyles(races, stateList());

  it("styles every state, including ones with no race", () => {
    expect(Object.keys(styles)).toHaveLength(51);
    expect(styles["CA"]).toEqual({
      tone: "no-race",
      label: "CA: no race this year".replace("CA", "California"),
    });
  });

  it("colours called states and hatches uncalled ones", () => {
    expect(styles["TX"]?.tone).toBe("rep");
    expect(styles["NE"]?.tone).toBe("ind");
    expect(styles["ME"]).toMatchObject({ tone: "uncalled", pattern: "hatch" });
  });

  it("matches House races to their district shapes", () => {
    const district: Race = {
      ...senate("PA", { kind: "not-called" }),
      key: { office: "house", state: "PA", district: 7, special: false },
    };
    expect(shapeStyles([district], [{ id: "PA-07", name: "PA-7" }])["PA-07"]?.tone).toBe(
      "uncalled",
    );
  });
});

describe("detailsByShape", () => {
  it("indexes race details by the shape they're drawn on", () => {
    expect(Object.keys(detailsByShape(races))).toEqual(["TX", "ME", "NE"]);
  });
});

describe("legendItems", () => {
  it("counts calls by party, shows independents only when there are some, and drops 'no race' for the House", () => {
    expect(legendItems(races, "senate")).toEqual([
      { tone: "dem", label: "Democratic", count: 0 },
      { tone: "rep", label: "Republican", count: 1 },
      { tone: "ind", label: "Independent or other", count: 1 },
      { tone: "uncalled", label: "Not yet called", count: 1, hatched: true },
      { tone: "no-race", label: "No race this year" },
    ]);
    expect(legendItems(races.slice(0, 1), "house").map((item) => item.tone)).toEqual([
      "dem",
      "rep",
      "uncalled",
    ]);
  });
});
