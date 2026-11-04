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

export type LegendItem = { tone: Tone; label: string; count?: number; hatched?: boolean };
