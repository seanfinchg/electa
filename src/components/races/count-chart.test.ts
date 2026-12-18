import { describe, expect, it } from "vitest";

import { domainOf, niceTicks, stepPath, yOf } from "@/components/races/count-chart.ts";

const box = { width: 100, height: 50 };

describe("niceTicks", () => {
  it("rounds the axis up to a readable maximum", () => {
    expect(niceTicks(1_200_000)).toEqual([0, 500_000, 1_000_000, 1_500_000]);
    expect(niceTicks(100)).toEqual([0, 50, 100]);
    expect(niceTicks(0)).toEqual([0]);
  });
});

describe("domainOf", () => {
  it("spans the recorded times and rounds the top value up", () => {
    expect(
      domainOf([
        { at: 10, value: 5 },
        { at: 30, value: 90 },
      ]),
    ).toEqual({ from: 10, to: 30, max: 100 });
  });

  it("uses a fixed ceiling when given one", () => {
    expect(domainOf([{ at: 10, value: 5 }], 100)?.max).toBe(100);
  });

  it("is missing when nothing has a value", () => {
    expect(domainOf([{ at: 10 }])).toBeUndefined();
    expect(domainOf([])).toBeUndefined();
  });
});

describe("stepPath", () => {
  it("holds each value until the next update", () => {
    const samples = [
      { at: 0, value: 0 },
      { at: 50, value: 50 },
      { at: 100, value: 100 },
    ];
    const domain = { from: 0, to: 100, max: 100 };
    expect(stepPath(samples, domain, box)).toBe("M0 50H50V25H100V0");
  });

  it("breaks the line where a value is missing instead of bridging it", () => {
    const samples = [{ at: 0, value: 10 }, { at: 50 }, { at: 100, value: 10 }];
    const domain = { from: 0, to: 100, max: 100 };
    expect(stepPath(samples, domain, box)).toBe("M0 45M100 45");
  });
});

describe("yOf", () => {
  it("puts zero on the baseline and a single recorded update at the right edge", () => {
    const domain = { from: 5, to: 5, max: 100 };
    expect(stepPath([{ at: 5, value: 50 }], domain, box)).toBe("M100 25");
    expect(yOf(0, domain, box)).toBe(50);
  });
});
