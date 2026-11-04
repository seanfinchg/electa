import { describe, expect, it } from "vitest";

import { formatLead, formatLeadPoints, formatLeadSize } from "@/lib/format/lead.ts";

describe("formatLeadPoints", () => {
  it("shows one decimal place", () => {
    expect(formatLeadPoints(2.43, 1203)).toBe("2.4 points");
    expect(formatLeadPoints(3, 900)).toBe("3.0 points");
  });

  it("never rounds a real lead down to zero points", () => {
    expect(formatLeadPoints(0, 43)).toBe("under 0.1 points");
    expect(formatLeadPoints(0.04, 43)).toBe("under 0.1 points");
  });

  it("calls a race tied only when the votes are level", () => {
    expect(formatLeadPoints(0, 0)).toBe("tied");
    expect(formatLeadPoints(0)).toBe("tied");
  });
});

describe("formatLead", () => {
  it("gives points and votes", () => {
    expect(formatLead(2.43, 1203)).toBe("Lead: 2.4 points (1,203 votes)");
  });

  it("fixes the zero-points lead on the dashboard", () => {
    expect(formatLead(0, 43)).toBe("Lead: under 0.1 points (43 votes)");
  });

  it("uses the singular for a one-vote lead", () => {
    expect(formatLead(0, 1)).toBe("Lead: under 0.1 points (1 vote)");
  });

  it("leaves votes out when the source gives none", () => {
    expect(formatLead(1.25)).toBe("Lead: 1.3 points");
  });

  it("says tied when the counts are level", () => {
    expect(formatLead(0, 0)).toBe("Tied on votes");
  });
});

describe("formatLeadSize", () => {
  it("gives points and votes without the label", () => {
    expect(formatLeadSize(2.43, 1203)).toBe("2.4 points (1,203 votes)");
  });

  it("falls back to votes when the source gives no shares", () => {
    expect(formatLeadSize(undefined, 1203)).toBe("1,203 votes");
  });

  it("says when neither is reported", () => {
    expect(formatLeadSize()).toBe("Not reported");
  });
});
