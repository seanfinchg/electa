import { describe, expect, it } from "vitest";

import { hasAtLargeSeat, stateByName, stateByPostal } from "@/lib/geo/states.ts";

describe("stateByPostal", () => {
  it("finds a state by its abbreviation in any case", () => {
    expect(stateByPostal("mi")?.name).toBe("Michigan");
  });
});

describe("stateByName", () => {
  it("finds a state by its full name", () => {
    expect(stateByName("North Carolina")?.postal).toBe("NC");
    expect(stateByName(" texas ")?.postal).toBe("TX");
  });

  it("matches exact names only", () => {
    expect(stateByName("Texas Democratic")).toBeUndefined();
    expect(stateByName("Carolina")).toBeUndefined();
  });
});

describe("hasAtLargeSeat", () => {
  it("is true for single-seat states only", () => {
    expect(hasAtLargeSeat("AK")).toBe(true);
    expect(hasAtLargeSeat("wy")).toBe(true);
    expect(hasAtLargeSeat("MT")).toBe(false);
    expect(hasAtLargeSeat("PA")).toBe(false);
  });
});
