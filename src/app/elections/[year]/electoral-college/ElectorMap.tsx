import type { ElectorShape } from "@/app/elections/[year]/electoral-college/electoral-map.ts";
import type { ElectorAllocation } from "@/lib/schedule/electors.ts";

// A neutral map of electoral votes per state: one fill for every state, so it can't read as a
// projection. Numbers sit on each state; small north-eastern states are listed underneath.
export const ElectorMap = ({
  title,
  shapes,
  small,
}: {
  title: string;
  shapes: readonly ElectorShape[];
  small: readonly ElectorAllocation[];
}) => (
  <figure className="flex flex-col gap-3">
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <svg
        viewBox="0 0 975 610"
        aria-labelledby="elector-map-title"
        className="block h-auto w-full"
      >
        <title id="elector-map-title">{title}</title>
        {shapes.map((shape) => (
          <path
            key={shape.id}
            d={shape.d}
            className="fill-no-race stroke-map-edge"
            strokeWidth="0.8"
          >
            <title>{shape.label}</title>
          </path>
        ))}
        {shapes
          .filter((shape) => shape.showNumber)
          .map((shape) => (
            <text
              key={shape.id}
              x={shape.labelAt[0]}
              y={shape.labelAt[1]}
              textAnchor="middle"
              dominantBaseline="central"
              aria-hidden="true"
              className="fill-ink text-3xl font-semibold tabular-nums md:text-xl"
            >
              {shape.electors}
            </text>
          ))}
      </svg>
    </div>
    <figcaption className="flex flex-col gap-1 text-sm text-muted">
      <span>
        Small states: {small.map((state) => `${state.state} ${state.electors}`).join(" · ")}
      </span>
      <span>Electoral votes per state for 2028. The table below has the same figures as text.</span>
    </figcaption>
  </figure>
);
