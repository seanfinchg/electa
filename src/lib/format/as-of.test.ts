import { describe, expect, it } from "vitest";

import { formatAsOf } from "@/lib/format/as-of.ts";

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
