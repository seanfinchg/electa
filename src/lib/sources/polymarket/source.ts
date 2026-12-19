import type { SourceMeta } from "@/lib/sources/fetch-source.ts";

export const POLYMARKET: SourceMeta = {
  id: "polymarket",
  name: "Polymarket",
  url: "https://polymarket.com/",
};

// Each event's page on polymarket.com, from the slug the API returns.
export const polymarketEventUrl = (slug: string): string =>
  `https://polymarket.com/event/${encodeURIComponent(slug)}`;
