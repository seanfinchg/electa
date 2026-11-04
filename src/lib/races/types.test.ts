import { describe, expect, it } from "vitest";

import { raceId } from "@/lib/races/types.ts";

describe("raceId", () => {
  it("builds readable ids for statewide races", () => {
    expect(raceId("2026-general", { office: "senate", state: "PA", special: false })).toBe(
      "2026-general-senate-PA",
    );
    expect(raceId("2026-general", { office: "senate", state: "OH", special: true })).toBe(
      "2026-general-senate-OH-special",
    );
    expect(raceId("2026-general", { office: "governor", state: "GA", special: false })).toBe(
      "2026-general-governor-GA",
    );
  });

  it("pads House districts and names at-large seats", () => {
    expect(
      raceId("2026-general", { office: "house", state: "PA", district: 7, special: false }),
    ).toBe("2026-general-house-PA-07");
    expect(
      raceId("2026-general", { office: "house", state: "WY", district: 0, special: false }),
    ).toBe("2026-general-house-WY-AL");
  });
});
