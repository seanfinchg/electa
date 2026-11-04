"use client";

import { useState } from "react";

import { FILL_CLASS, type ShapeStyle } from "@/components/map/tones.ts";
import type { MapShape } from "@/lib/geo/state-shapes.ts";

type Props = {
  title: string;
  // Prefix for element ids; the matching data table gives each row id `${idPrefix}-row-${shapeId}`.
  idPrefix: string;
  shapes: readonly MapShape[];
  viewBox: string;
  styles: Readonly<Record<string, ShapeStyle>>;
  fallback: ShapeStyle;
};

// An accessible choropleth. Every shape is a link (focusable, with a spoken label) to its row in
// the data table that accompanies the map; hovering or focusing shows the label below the map.
export const UsMap = ({ title, idPrefix, shapes, viewBox, styles, fallback }: Props) => {
  const [active, setActive] = useState<string | undefined>(undefined);
  const activeStyle = active === undefined ? undefined : (styles[active] ?? fallback);

  return (
    <figure className="flex flex-col gap-2">
      <svg
        viewBox={viewBox}
        aria-labelledby={`${idPrefix}-title`}
        className="h-auto w-full touch-manipulation"
        onMouseLeave={() => setActive(undefined)}
      >
        <title id={`${idPrefix}-title`}>{title}</title>
        <defs>
          <pattern
            id="hatch"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="6" className="stroke-surface" strokeWidth="2.5" />
          </pattern>
        </defs>
        {shapes.map((shape) => {
          const style = styles[shape.id] ?? fallback;
          const selected = shape.id === active;
          return (
            <a
              key={shape.id}
              href={`#${idPrefix}-row-${shape.id}`}
              aria-label={style.label}
              onMouseEnter={() => setActive(shape.id)}
              onFocus={() => setActive(shape.id)}
              className="cursor-pointer outline-none"
            >
              <path
                d={shape.d}
                className={`${FILL_CLASS[style.tone]} stroke-surface transition-opacity motion-reduce:transition-none ${
                  active !== undefined && !selected ? "opacity-70" : ""
                }`}
                strokeWidth={selected ? 2.5 : 1}
              />
              {style.pattern === "hatch" && (
                <path d={shape.d} fill="url(#hatch)" className="pointer-events-none" />
              )}
              {selected && (
                <path
                  d={shape.d}
                  className="pointer-events-none fill-none stroke-ink"
                  strokeWidth={2}
                />
              )}
            </a>
          );
        })}
      </svg>
      <figcaption aria-live="polite" className="min-h-6 text-sm text-ink">
        {activeStyle?.label ?? "Hover over, tap or tab to a state for details."}
      </figcaption>
    </figure>
  );
};
