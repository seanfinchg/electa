import { describe, expect, it } from "vitest";

import { currentNavHref, FOOTER_LINKS, isActive, NAV_ITEMS } from "@/components/shell/nav.ts";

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

  it("doesn't repeat a primary destination in the footer-only links", () => {
    const primary = new Set(NAV_ITEMS.map((item) => item.href));
    expect(FOOTER_LINKS.filter((link) => primary.has(link.href))).toEqual([]);
  });
});

describe("currentNavHref", () => {
  it("marks race pages as part of the live map", () => {
    expect(currentNavHref("/races/2026-general-senate-GA")).toBe("/map");
    expect(currentNavHref("/races/history/senate-GA")).toBe("/map");
  });

  it("finds nested pages and nothing for unknown paths", () => {
    expect(currentNavHref("/polls/house/CA-07")).toBe("/polls");
    expect(currentNavHref("/")).toBe("/");
    expect(currentNavHref("/elsewhere")).toBeUndefined();
  });
});
