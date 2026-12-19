import { describe, expect, it } from "vitest";

import {
  electorShapes,
  shapeLabel,
  smallStates,
} from "@/app/elections/[year]/electoral-college/electoral-map.ts";
import { stateShapes } from "@/lib/geo/state-shapes.ts";
import { electorAllocation } from "@/lib/schedule/electors.ts";

const allocations = electorAllocation();
const allocationFor = (state: string) => {
  const row = allocations.find((each) => each.state === state);
  if (row === undefined) throw new Error(`no allocation for ${state}`);
  return row;
};

describe("shapeLabel", () => {
  it("names the state, its electoral votes and any district split", () => {
    expect(shapeLabel(allocationFor("TX"))).toBe("Texas: 40 electoral votes");
    expect(shapeLabel(allocationFor("ME"))).toBe(
      "Maine: 4 electoral votes (2 statewide, 1 for each of 2 districts)",
    );
  });
});

describe("electorShapes", () => {
  const shapes = electorShapes(stateShapes(), allocations);

  it("gives every state and DC a shape with its electoral votes", () => {
    expect(shapes).toHaveLength(51);
    expect(shapes.reduce((sum, shape) => sum + shape.electors, 0)).toBe(538);
  });

  it("leaves numbers off the small states, which are listed instead", () => {
    expect(shapes.find((shape) => shape.id === "RI")?.showNumber).toBe(false);
    expect(shapes.find((shape) => shape.id === "CA")?.showNumber).toBe(true);
    expect(smallStates(allocations).map((state) => state.state)).toEqual([
      "VT",
      "NH",
      "MA",
      "RI",
      "CT",
      "NJ",
      "DE",
      "MD",
      "DC",
    ]);
  });
});
