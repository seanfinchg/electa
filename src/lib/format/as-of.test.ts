import { describe, expect, it } from "vitest";

import { formatAge, formatAsOf, formatTimestamp } from "@/lib/format/as-of.ts";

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

describe("formatAge", () => {
  it("says just now under a minute", () => {
    expect(formatAge("2026-11-04T03:29:30Z", now)).toBe("just now");
  });

  it("counts minutes under an hour, without repeating the word Updated", () => {
    expect(formatAge("2026-11-04T03:18:00Z", now)).toBe("12 min ago");
  });

  it("says nothing after an hour, when the timestamp beside it is enough", () => {
    expect(formatAge("2026-11-04T01:05:00Z", now)).toBeUndefined();
  });

  it("says nothing for an unparseable time", () => {
    expect(formatAge("not a date", now)).toBeUndefined();
  });
});

describe("formatTimestamp", () => {
  it("shows the date and time in Eastern time, whatever the visitor's zone", () => {
    expect(formatTimestamp("2026-11-04T07:39:08Z")).toBe("Nov 4, 2:39 AM EST");
    expect(formatTimestamp("2026-11-03T23:00:00Z")).toBe("Nov 3, 6:00 PM EST");
  });

  it("names the day of data from weeks ago, not just its time", () => {
    expect(formatTimestamp("2026-11-24T17:49:00Z")).toBe("Nov 24, 12:49 PM EST");
  });

  it("handles an unparseable time", () => {
    expect(formatTimestamp("soon")).toBe("an unknown time");
  });
});
