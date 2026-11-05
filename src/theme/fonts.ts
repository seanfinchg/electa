import { Newsreader, Public_Sans } from "next/font/google";

// The type pairing (docs/brand.md). Both are SIL Open Font License 1.1 and self-hosted by
// next/font at build time, so visitors never request Google. Each sets a CSS variable that
// --electa-font-sans and --electa-font-serif in tokens.css read.
const sans = Public_Sans({ subsets: ["latin"], variable: "--font-public-sans", display: "swap" });

const serif = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
  axes: ["opsz"],
});

export const FONT_VARIABLES = `${sans.variable} ${serif.variable}`;
