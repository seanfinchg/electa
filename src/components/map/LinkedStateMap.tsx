import { FILL_CLASS, type LegendItem, type ShapeStyle } from "@/components/map/tones.ts";
import type { MapShape } from "@/lib/geo/state-shapes.ts";

type Props = {
  title: string;
  shapes: readonly MapShape[];
  // Shapes with a style link to its page; the rest take the fallback and no link.
  styles: Readonly<Record<string, ShapeStyle & { href: string }>>;
  fallback: ShapeStyle;
  legend: readonly LegendItem[];
};

// A static state map with no client code: each styled state is a link (to a seat's history, for
// example) named for screen readers, with the same label as a hover tooltip. For maps that need
// live data, zoom or a details panel, use ResultsMap.
export const LinkedStateMap = ({ title, shapes, styles, fallback, legend }: Props) => (
  <figure className="flex flex-col gap-3">
    <ul aria-label="Legend" className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink">
      {legend.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <rect
              width="16"
              height="16"
              rx="3"
              className={`${FILL_CLASS[item.tone]} stroke-line`}
            />
            {item.hatched === true && (
              <path
                d="M-2 6 6 -2 M-2 14 14 -2 M6 18 18 6"
                className="stroke-map-edge"
                strokeWidth="2"
              />
            )}
          </svg>
          {item.label}
          {item.count === undefined ? "" : ` (${item.count})`}
        </li>
      ))}
    </ul>
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <svg viewBox="0 0 975 610" aria-labelledby="linked-map-title" className="block h-auto w-full">
        <title id="linked-map-title">{title}</title>
        <defs>
          <pattern
            id="linked-hatch"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" className={FILL_CLASS.uncalled} />
            <line x1="0" y1="0" x2="0" y2="6" className="stroke-map-edge" strokeWidth="2.5" />
          </pattern>
        </defs>
        {shapes.map((shape) => {
          const style = styles[shape.id];
          if (style === undefined) {
            return (
              <path
                key={shape.id}
                d={shape.d}
                className={`${FILL_CLASS[fallback.tone]} stroke-map-edge`}
                strokeWidth="0.8"
              >
                <title>{`${shape.name}: ${fallback.label}`}</title>
              </path>
            );
          }
          const hatched = style.pattern === "hatch";
          return (
            <a key={shape.id} href={style.href} aria-label={style.label} className="group">
              <title>{style.label}</title>
              <path
                d={shape.d}
                {...(hatched ? { fill: "url(#linked-hatch)" } : {})}
                className={`${hatched ? "" : FILL_CLASS[style.tone]} stroke-map-edge group-hover:opacity-80 group-focus-visible:stroke-ink`}
                strokeWidth="0.8"
              />
            </a>
          );
        })}
      </svg>
    </div>
    <figcaption className="text-sm text-muted">
      Select a state for its full election history. The table below has the same figures as text.
    </figcaption>
  </figure>
);
