import { describe, expect, it } from "vitest";

import { isActive, NAV_ITEMS } from "@/components/shell/nav.ts";

describe("isActive", () => {
  it("marks home active only on the home page", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/map", "/")).toBe(false);
  });

  it("marks a section active on its sub-pages but not on look-alike paths", () => {
    expect(isActive("/map", "/map")).toBe(true);
    expect(isActive("/map/house", "/map")).toBe(true);
    expect(isActive("/mapping", "/map")).toBe(false);
  });
});

describe("NAV_ITEMS", () => {
  it("has unique destinations", () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});
