import type { MetadataRoute } from "next";

// The production host. Netlify builds only prod (D-31), so every listed URL points there.
export const SITE_URL = "https://electa.seanfinch.com";

// Hub pages with no route parameters. /map, /president and /shifts redirect to a default view
// that is listed on its own, and /version.json is a machine endpoint, not a page.
export const STATIC_PATHS = [
  "/",
  "/elections",
  "/live",
  "/markets",
  "/polls",
  "/polls/past",
  "/sources",
  "/states",
  "/vote",
] as const;

// Absolute sitemap entries for site paths, first occurrence kept, in the order given. A path
// that isn't site-relative is a bug in the caller, so it throws rather than ship a bad URL.
export const sitemapEntries = (paths: readonly string[]): MetadataRoute.Sitemap =>
  [...new Set(paths)].map((path) => {
    if (!path.startsWith("/") || path.startsWith("//")) {
      throw new Error(`sitemap path must start with a single "/": ${path}`);
    }
    return { url: `${SITE_URL}${path}` };
  });
