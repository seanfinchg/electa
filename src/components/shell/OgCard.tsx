import { OG_STYLE } from "@/theme/og-card.ts";

// The share card behind og:image, in Electa's paper, ink and teal (docs/brand.md). It carries a
// heading only, never a number, so it can't go stale or show a fact without its source. next/og
// renders it without the site's CSS, hence style objects instead of classes.

export const OG_SIZE = { width: 1200, height: 630 } as const;

export const OgCard = ({ kicker, heading }: { kicker: string; heading: string }) => (
  <div style={OG_STYLE.card}>
    <div style={OG_STYLE.kicker}>{kicker}</div>
    <div style={OG_STYLE.heading}>{heading}</div>
    <div style={OG_STYLE.wordmark}>Electa</div>
  </div>
);
