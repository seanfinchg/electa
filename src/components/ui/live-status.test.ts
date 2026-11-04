import { describe, expect, it } from "vitest";

import { liveStatus, STALE_AFTER_MS, type LiveFeed } from "@/components/ui/live-status.ts";

const now = new Date("2026-11-04T07:40:00Z");
const house: LiveFeed = { label: "House", ok: true, asOf: "2026-11-04T07:39:20Z" };
const senate: LiveFeed = { label: "Senate", ok: true, asOf: "2026-11-04T07:38:00Z" };

describe("liveStatus", () => {
  it("is live when every source answered recently, with the newest update time", () => {
    expect(liveStatus([senate, house], now)).toEqual({
      kind: "live",
      updatedAt: "2026-11-04T07:39:20Z",
    });
  });

  it("is stale when no source has changed for the stale window", () => {
    const later = new Date(Date.parse(house.asOf) + STALE_AFTER_MS);
    expect(liveStatus([senate, house], later)).toEqual({
      kind: "stale",
      updatedAt: "2026-11-04T07:39:20Z",
    });
  });

  it("names the sections whose source failed while others still answer", () => {
    expect(liveStatus([senate, { label: "House", ok: false }], now)).toEqual({
      kind: "partial",
      updatedAt: "2026-11-04T07:38:00Z",
      failed: ["House"],
    });
  });

  it("is down when no source answered", () => {
    expect(liveStatus([{ label: "House", ok: false }], now)).toEqual({
      kind: "down",
      failed: ["House"],
    });
  });

  it("doesn't judge staleness without the visitor's clock", () => {
    expect(liveStatus([senate], undefined).kind).toBe("live");
  });
});
