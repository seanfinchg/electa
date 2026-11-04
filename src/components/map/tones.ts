import type { Tone } from "@/lib/map/style.ts";

export type { LegendItem, ShapeStyle, Tone } from "@/lib/map/style.ts";

// Literal class names so Tailwind generates them.
export const FILL_CLASS: Readonly<Record<Tone, string>> = {
  dem: "fill-dem",
  rep: "fill-rep",
  ind: "fill-ind",
  "dem-soft": "fill-dem-soft",
  "rep-soft": "fill-rep-soft",
  "ind-soft": "fill-ind-soft",
  uncalled: "fill-uncalled",
  "no-race": "fill-no-race",
};
