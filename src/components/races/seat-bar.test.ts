import { describe, expect, it } from "vitest";

import { seatSegments } from "@/components/races/seat-bar.ts";

describe("seatSegments", () => {
  it("lays out Democrats, undecided, then Republicans across the bar", () => {
    const segments = seatSegments(
      [
        { party: "republican", label: "Republicans", seats: 40 },
        { party: "democratic", label: "Democrats", seats: 50 },
      ],
      100,
    );
    expect(segments.map(({ label, seats, x, width }) => ({ label, seats, x, width }))).toEqual([
      { label: "Democrats", seats: 50, x: 0, width: 500 },
      { label: "Undecided", seats: 10, x: 500, width: 100 },
      { label: "Republicans", seats: 40, x: 600, width: 400 },
    ]);
  });

  it("has no undecided segment once every seat is decided", () => {
    const segments = seatSegments(
      [
        { party: "democratic", label: "Democrats", seats: 48 },
        { party: "independent", label: "Independents", seats: 2 },
        { party: "republican", label: "Republicans", seats: 50 },
      ],
      100,
    );
    expect(segments.map((segment) => segment.label)).toEqual([
      "Democrats",
      "Independents",
      "Republicans",
    ]);
    expect(segments.at(-1)?.x).toBe(500);
  });
});
