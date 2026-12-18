import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { buildDistrictMap, districtName } from "@/lib/geo/district-shapes.ts";

const topology: unknown = JSON.parse(
  readFileSync(new URL("../../../public/geo/house-2026.topo.json", import.meta.url), "utf8"),
);

describe("districtName", () => {
  it("names numbered and at-large districts", () => {
    expect(districtName("PA-07")).toBe("Pennsylvania's 7th District");
    expect(districtName("NY-12")).toBe("New York's 12th District");
    expect(districtName("CA-22")).toBe("California's 22nd District");
    expect(districtName("TX-01")).toBe("Texas's 1st District");
    expect(districtName("WY-AL")).toBe("Wyoming at-large");
  });
});

describe("buildDistrictMap", () => {
  const map = buildDistrictMap(topology);

  it("has the 435 voting districts, each once", () => {
    expect(map.districts).toHaveLength(435);
    expect(new Set(map.districts.map((shape) => shape.id)).size).toBe(435);
  });

  it("fits every district inside the 975 × 610 frame", () => {
    for (const shape of map.districts) {
      const [x, y] = shape.labelAt;
      expect({ id: shape.id, inside: x > 0 && x < 975 && y > 0 && y < 610 }).toEqual({
        id: shape.id,
        inside: true,
      });
    }
  });

  it("has a zoom box for each state with districts, and state borders", () => {
    expect(Object.keys(map.stateBounds)).toHaveLength(50);
    const [, , width, height] = map.stateBounds["RI"] ?? [0, 0, 0, 0];
    expect(width).toBeGreaterThan(0);
    expect(height).toBeGreaterThan(0);
    expect(map.stateBorders.startsWith("M")).toBe(true);
  });
});

describe("buildDistrictMap input checks", () => {
  it("rejects data that isn't the district topology", () => {
    expect(() => buildDistrictMap({ type: "FeatureCollection" })).toThrow(/unexpected shape/);
  });
});
