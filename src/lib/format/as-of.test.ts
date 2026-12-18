import { describe, expect, it } from "vitest";

import { formatAsOf, formatClock } from "@/lib/format/as-of.ts";

const now = new Date("2026-11-04T03:30:00Z"); // 10:30 PM Eastern on Election Night

describe("formatAsOf", () => {
  it("says just now under a minute", () => {
    expect(formatAsOf("2026-11-04T03:29:30Z", now)).toBe("Updated just now");
  });

  it("counts minutes under an hour", () => {
    expect(formatAsOf("2026-11-04T03:18:00Z", now)).toBe("Updated 12 min ago");
  });

  it("switches to an Eastern-time stamp after an hour", () => {
    expect(formatAsOf("2026-11-04T01:05:00Z", now)).toBe("Updated Nov 3, 8:05 PM EST");
  });

  it("handles an unparseable time", () => {
    expect(formatAsOf("not a date", now)).toBe("Update time unknown");
  });
});

describe("formatClock", () => {
  it("shows the time of day in Eastern time, whatever the visitor's zone", () => {
    expect(formatClock("2026-11-04T07:39:08Z")).toBe("2:39 AM EST");
    expect(formatClock("2026-11-03T23:00:00Z")).toBe("6:00 PM EST");
  });

  it("handles an unparseable time", () => {
    expect(formatClock("soon")).toBe("an unknown time");
  });
});
