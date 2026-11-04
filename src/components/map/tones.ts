// How a map shape is painted. `pattern` adds hatching so status never depends on colour alone.
export type Tone =
  | "dem"
  | "rep"
  | "ind"
  | "dem-soft"
  | "rep-soft"
  | "ind-soft"
  | "uncalled"
  | "no-race";

export type ShapeStyle = {
  tone: Tone;
  // Read by screen readers and shown in the popover: "Pennsylvania: Republican, called by AP".
  label: string;
  pattern?: "hatch";
};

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

export const SWATCH_CLASS: Readonly<Record<Tone, string>> = {
  dem: "bg-dem",
  rep: "bg-rep",
  ind: "bg-ind",
  "dem-soft": "bg-dem-soft",
  "rep-soft": "bg-rep-soft",
  "ind-soft": "bg-ind-soft",
  uncalled: "bg-uncalled",
  "no-race": "bg-no-race",
};
