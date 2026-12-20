import type { MapShape } from "@/lib/geo/state-shapes.ts";
import type { ElectorAllocation } from "@/lib/schedule/electors.ts";

// Only 2028 has a presidential election among the years Electa covers ahead.
export const MAP_YEAR = "2028";

// States too small on the map to hold a number; they're listed beside it instead.
const SMALL_STATES = new Set(["VT", "NH", "MA", "RI", "CT", "NJ", "DE", "MD", "DC"]);

export type ElectorShape = MapShape & { electors: number; label: string; showNumber: boolean };

// "Maine: 4 electoral votes (2 statewide, 1 per district)". Read by screen readers and shown on
// hover; the number on the map repeats it.
export const shapeLabel = (allocation: ElectorAllocation): string =>
  allocation.method.kind === "district"
    ? `${allocation.name}: ${allocation.electors} electoral votes (2 statewide, 1 for each of ${allocation.method.districts} districts)`
    : `${allocation.name}: ${allocation.electors} electoral votes`;

export const electorShapes = (
  shapes: readonly MapShape[],
  allocations: readonly ElectorAllocation[],
): ElectorShape[] => {
  const byState = new Map(allocations.map((allocation) => [allocation.state, allocation]));
  return shapes.flatMap((shape) => {
    const allocation = byState.get(shape.id);
    if (allocation === undefined) return [];
    return [
      {
        ...shape,
        electors: allocation.electors,
        label: shapeLabel(allocation),
        showNumber: !SMALL_STATES.has(shape.id),
      },
    ];
  });
};

// The small states, in the order they're listed beside the map (north to south).
export const smallStates = (allocations: readonly ElectorAllocation[]): ElectorAllocation[] =>
  [...SMALL_STATES].flatMap((state) => allocations.filter((each) => each.state === state));
