import { describe, expect, it } from "vitest";

import { SITE_URL, sitemapEntries, STATIC_PATHS } from "@/app/sitemap-entries.ts";

describe("sitemapEntries", () => {
  it("prefixes every path with the production host", () => {
    const urls = sitemapEntries(["/", "/states/ca", "/polls/senate/ga"]).map((entry) => entry.url);
    expect(urls).toEqual([
      "https://electa.seanfinch.com/",
      "https://electa.seanfinch.com/states/ca",
      "https://electa.seanfinch.com/polls/senate/ga",
    ]);
  });

  it("lists a path once even when two routes produce it", () => {
    const urls = sitemapEntries(["/map", "/vote", "/map"]).map((entry) => entry.url);
    expect(urls).toEqual([`${SITE_URL}/map`, `${SITE_URL}/vote`]);
  });

  it("rejects a path that isn't site-relative", () => {
    expect(() => sitemapEntries(["states/ca"])).toThrow(/single "\/"/);
    expect(() => sitemapEntries(["//evil.example/x"])).toThrow(/single "\/"/);
  });
});

describe("STATIC_PATHS", () => {
  it("holds each hub page once, home first", () => {
    expect(STATIC_PATHS[0]).toBe("/");
    expect(new Set(STATIC_PATHS).size).toBe(STATIC_PATHS.length);
  });
});
