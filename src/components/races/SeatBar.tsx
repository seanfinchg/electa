import { majorityLineX, seatSegments } from "@/components/races/seat-bar.ts";
import type { SeatCount } from "@/lib/races/types.ts";

// A chamber at a glance: seats per party, the undecided remainder, and the majority line.
// Drawn in SVG so widths are attributes, not inline styles or arbitrary classes.
export const SeatBar = ({
  seats,
  size,
  majority,
}: {
  seats: readonly SeatCount[];
  size: number;
  // Omitted for bodies without a majority (governors).
  majority?: number;
}) => {
  const segments = seatSegments(seats, size);
  const majorityX = majority === undefined ? undefined : majorityLineX(seats, size, majority);
  return (
    <figure className="flex flex-col gap-2">
      {/* Stretched to the card's width; strokes keep their pixel width. Segments are parted by a
          map-edge hairline and the majority line is drawn in ink across the bar. */}
      <svg
        viewBox="0 0 1000 40"
        preserveAspectRatio="none"
        className="h-8 w-full overflow-visible"
        aria-hidden="true"
      >
        {segments.map((segment) => (
          <rect
            key={segment.key}
            x={segment.x}
            y={6}
            width={segment.width}
            height={28}
            className={`${segment.fillClass} stroke-map-edge`}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {majorityX !== undefined && (
          <line
            x1={majorityX}
            x2={majorityX}
            y1={0}
            y2={40}
            className="stroke-ink"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink">
        {segments.map((segment) => (
          <span key={segment.key}>
            <span className="font-semibold">{segment.label}</span> {segment.seats}
          </span>
        ))}
        {majority !== undefined && <span className="text-muted">{majority} for a majority</span>}
      </figcaption>
    </figure>
  );
};
