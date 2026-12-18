import { describe, expect, it } from "vitest";

import {
  boxToViewBox,
  FULL_VIEW,
  interpolateBox,
  strokeScale,
  zoomBoxFor,
} from "@/components/map/map-zoom.ts";

const aspect = FULL_VIEW[2] / FULL_VIEW[3];

describe("zoomBoxFor", () => {
  it("keeps the map's aspect ratio and centres on the state", () => {
    const [x, y, w, h] = zoomBoxFor([400, 200, 200, 50]);
    expect(w / h).toBeCloseTo(aspect, 5);
    expect(x + w / 2).toBeCloseTo(500, 5);
    expect(y + h / 2).toBeCloseTo(225, 5);
  });

  it("doesn't zoom further than the minimum width for tiny states", () => {
    expect(zoomBoxFor([900, 200, 4, 6])[2]).toBeGreaterThanOrEqual(140);
  });
});

describe("interpolateBox", () => {
  it("starts at the source, ends at the target, and clamps outside 0–1", () => {
    const to = [100, 100, 200, 125] as const;
    expect(interpolateBox(FULL_VIEW, to, 0)).toEqual(FULL_VIEW);
    expect(interpolateBox(FULL_VIEW, to, 1)).toEqual(to);
    expect(interpolateBox(FULL_VIEW, to, 2)).toEqual(to);
    expect(interpolateBox(FULL_VIEW, to, 0.5)[2]).toBeCloseTo(587.5, 5);
  });
});

describe("boxToViewBox and strokeScale", () => {
  it("formats a view box and scales strokes with the zoom", () => {
    expect(boxToViewBox([0, 0, 975, 610])).toBe("0.0 0.0 975.0 610.0");
    expect(strokeScale([0, 0, 97.5, 61])).toBeCloseTo(0.1, 5);
  });
});
