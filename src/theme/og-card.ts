// Styles for the og:image share card. next/og (Satori) renders JSX to a PNG without the site's
// CSS, so classes and tokens can't reach it; these are the light tokens as literals, and
// og-card.test.ts checks they still equal tokens.css.

export const OG_COLOR = {
  bg: "#f7f5f0",
  ink: "#16181c",
  muted: "#5c5f66",
  accent: "#0a6b63",
} as const;

export const OG_STYLE = {
  card: {
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    padding: 72,
    background: OG_COLOR.bg,
    color: OG_COLOR.ink,
    borderTop: `24px solid ${OG_COLOR.accent}`,
  },
  kicker: { display: "flex", fontSize: 36, color: OG_COLOR.muted },
  heading: { display: "flex", fontSize: 80, fontWeight: 700, lineHeight: 1.1 },
  wordmark: { display: "flex", fontSize: 40, fontWeight: 700, color: OG_COLOR.accent },
} as const;
