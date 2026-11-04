import { FILL_CLASS, type Tone } from "@/components/map/tones.ts";

export type LegendItem = { tone: Tone; label: string; count?: number; hatched?: boolean };

// Swatches are drawn the same way as map shapes (fill class plus the hatch lines), so the legend
// always matches the map in both themes.
const Swatch = ({ tone, hatched }: { tone: Tone; hatched: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="shrink-0">
    <rect width="16" height="16" rx="3" className={`${FILL_CLASS[tone]} stroke-line`} />
    {hatched && (
      <path d="M-2 6 6 -2 M-2 14 14 -2 M6 18 18 6" className="stroke-surface" strokeWidth="2" />
    )}
  </svg>
);

export const MapLegend = ({ items }: { items: readonly LegendItem[] }) => (
  <ul aria-label="Map legend" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink">
    {items.map((item) => (
      <li key={`${item.tone}-${item.label}`} className="flex items-center gap-2">
        <Swatch tone={item.tone} hatched={item.hatched === true} />
        <span>
          {item.label}
          {item.count === undefined ? "" : ` (${item.count})`}
        </span>
      </li>
    ))}
  </ul>
);
