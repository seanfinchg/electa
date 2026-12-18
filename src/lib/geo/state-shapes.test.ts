import { describe, expect, it } from "vitest";

import { stateShapes } from "@/lib/geo/state-shapes.ts";
import { STATES, stateByPostal } from "@/lib/geo/states.ts";

describe("stateShapes", () => {
  const shapes = stateShapes();

  it("has one shape for each of the 50 states and DC", () => {
    expect(shapes).toHaveLength(51);
    expect(new Set(shapes.map((shape) => shape.id))).toEqual(new Set(STATES.map((s) => s.postal)));
  });

  it("gives every shape path data and a label point inside the 975 × 610 frame", () => {
    for (const shape of shapes) {
      expect(shape.d.startsWith("M")).toBe(true);
      const [x, y] = shape.labelAt;
      expect({ id: shape.id, inside: x > 0 && x < 975 && y > 0 && y < 610 }).toEqual({
        id: shape.id,
        inside: true,
      });
    }
  });
});

describe("stateByPostal", () => {
  it("finds states case-insensitively and rejects unknown codes", () => {
    expect(stateByPostal("pa")?.name).toBe("Pennsylvania");
    expect(stateByPostal("PR")).toBeUndefined();
  });
});
