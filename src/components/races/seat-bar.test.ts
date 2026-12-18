import { describe, expect, it } from "vitest";

import { majorityLineX, seatSegments, uniqueKeys } from "@/components/races/seat-bar.ts";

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

  it("keeps the bar inside its width when the counts exceed the chamber", () => {
    const segments = seatSegments(
      [
        { party: "democratic", label: "Democrats", seats: 60 },
        { party: "republican", label: "Republicans", seats: 60 },
      ],
      100,
    );
    const last = segments.at(-1);
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeCloseTo(1000);
  });

  it("gives repeated labels distinct keys", () => {
    const segments = seatSegments(
      [
        { party: "independent", label: "Independent", seats: 1 },
        { party: "other", label: "Independent", seats: 1 },
      ],
      2,
    );
    expect(segments.map((segment) => segment.key)).toEqual(["Independent", "Independent-2"]);
  });
});

describe("majorityLineX", () => {
  it("places the majority line on the chamber's scale", () => {
    expect(majorityLineX([], 100, 51)).toBe(510);
  });

  it("moves with the bar when the counts exceed the chamber", () => {
    expect(majorityLineX([{ party: "democratic", label: "D", seats: 200 }], 100, 51)).toBe(255);
  });
});

describe("uniqueKeys", () => {
  it("numbers repeats and leaves first uses alone", () => {
    expect(uniqueKeys(["A", "B", "A", "A"])).toEqual(["A", "B", "A-2", "A-3"]);
  });
});
