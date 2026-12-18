import { describe, expect, it } from "vitest";

import { parseAddress, rateLimitText, toLookupState } from "@/app/vote/[state]/lookup.ts";
import { GOOGLE_CIVIC } from "@/lib/sources/google-civic/source.ts";

describe("parseAddress", () => {
  it("trims a usable address", () => {
    expect(parseAddress("  1 Main St, Springfield, IL  ")).toBe("1 Main St, Springfield, IL");
  });

  it("rejects an address that is too short, too long or not text", () => {
    expect(parseAddress("1 M")).toBeUndefined();
    expect(parseAddress("x".repeat(201))).toBeUndefined();
    expect(parseAddress(null)).toBeUndefined();
  });
});

describe("toLookupState", () => {
  it("keeps the places, source and time of a successful lookup", () => {
    const info = { electionName: "General", electionDay: "2026-11-03", places: [] };
    const state = toLookupState("1 Main St", {
      ok: true,
      data: info,
      asOf: "2026-11-04T12:00:00.000Z",
      source: GOOGLE_CIVIC,
    });
    expect(state).toEqual({
      status: "found",
      address: "1 Main St",
      info,
      asOf: "2026-11-04T12:00:00.000Z",
      source: GOOGLE_CIVIC,
    });
  });

  it("drops the server-side failure detail", () => {
    const state = toLookupState("1 Main St", {
      ok: false,
      reason: "http",
      detail: "HTTP 500",
      source: GOOGLE_CIVIC,
    });
    expect(state).toEqual({
      status: "unavailable",
      address: "1 Main St",
      reason: "http",
      source: GOOGLE_CIVIC,
    });
  });
});

describe("rateLimitText", () => {
  it("tells the visitor how many whole minutes to wait", () => {
    expect(rateLimitText(61)).toContain("Try again in 2 minutes");
    expect(rateLimitText(5)).toContain("Try again in 1 minute,");
  });
});
