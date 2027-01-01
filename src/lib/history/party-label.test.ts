import { describe, expect, it } from "vitest";

import { displayPartyLabel } from "@/lib/history/party-label.ts";

describe("displayPartyLabel", () => {
  it("shows the dataset's Democrat as Democratic, like the race pages", () => {
    expect(displayPartyLabel("Democrat")).toBe("Democratic");
  });

  it("keeps labels that carry their own meaning", () => {
    expect(displayPartyLabel("Democratic-Farmer-Labor")).toBe("Democratic-Farmer-Labor");
    expect(displayPartyLabel("Republican")).toBe("Republican");
    expect(displayPartyLabel("Libertarian")).toBe("Libertarian");
  });
});
