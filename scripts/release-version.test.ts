import { describe, expect, it } from "vitest";

import { monthPrefix, nextVersion } from "./release-version.ts";

const nov = new Date("2026-11-15T12:00:00Z");

describe("monthPrefix", () => {
  it("uses a two-digit month", () => {
    expect(monthPrefix(new Date("2026-05-10T12:00:00Z"))).toBe("2026.05");
  });

  it("uses the team's time zone, not UTC", () => {
    // 02:00 UTC on Dec 1 is still the evening of Nov 30 in Boston.
    expect(monthPrefix(new Date("2026-12-01T02:00:00Z"))).toBe("2026.11");
  });
});

describe("nextVersion", () => {
  it("starts at 1 when the month has no releases", () => {
    expect(nextVersion(nov, [])).toBe("2026.11.1");
  });

  it("counts up from the highest release this month", () => {
    expect(nextVersion(nov, ["2026.11.1", "2026.11.2"])).toBe("2026.11.3");
  });

  it("compares numbers, not text", () => {
    expect(nextVersion(nov, ["2026.11.9", "2026.11.10"])).toBe("2026.11.11");
  });

  it("restarts at 1 in a new month", () => {
    expect(nextVersion(nov, ["2026.10.4"])).toBe("2026.11.1");
  });

  it("ignores tags that aren't releases", () => {
    expect(nextVersion(nov, ["v2026.11.5", "2026.11.0", "2026.11.x", "2026.110.1", ""])).toBe(
      "2026.11.1",
    );
  });
});
