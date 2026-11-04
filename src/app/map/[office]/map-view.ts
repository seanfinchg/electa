import type { LegendItem } from "@/components/map/MapLegend.tsx";
import { STATES } from "@/lib/geo/states.ts";
import type { ShapeStyle } from "@/lib/map/style.ts";
import { stateMapStyle, tallyCalls } from "@/lib/races/map-status.ts";
import type { Office, Race } from "@/lib/races/types.ts";

// The statewide offices the map page covers. House has its own district map (E-6).
export const MAP_OFFICES = ["senate", "governor"] as const;
export type MapOffice = (typeof MAP_OFFICES)[number];

export const isMapOffice = (value: string): value is MapOffice =>
  MAP_OFFICES.some((office) => office === value);

export const OFFICE_TITLE: Readonly<Record<MapOffice, string>> = {
  senate: "Senate",
  governor: "Governor",
};

// Chamber size and majority, for the seat summary. Senate: 51 of 100 (the vice president breaks
// a 50–50 tie, so 50 can also control the chamber; the page says so).
export const CHAMBER: Readonly<Partial<Record<Office, { size: number; majority: number }>>> = {
  senate: { size: 100, majority: 51 },
  house: { size: 435, majority: 218 },
};

export const stateStyles = (races: readonly Race[]): Record<string, ShapeStyle> => {
  const byState = new Map<string, Race[]>();
  for (const race of races)
    byState.set(race.key.state, [...(byState.get(race.key.state) ?? []), race]);
  return Object.fromEntries(
    STATES.map((state) => [
      state.postal,
      stateMapStyle(state.name, byState.get(state.postal) ?? []),
    ]),
  );
};

export const legendItems = (races: readonly Race[]): LegendItem[] => {
  const tally = tallyCalls(races);
  const independents = tally.called.independent + tally.called.other;
  const items: LegendItem[] = [
    { tone: "dem", label: "Called: Democratic", count: tally.called.democratic },
    { tone: "rep", label: "Called: Republican", count: tally.called.republican },
  ];
  if (independents > 0)
    items.push({ tone: "ind", label: "Called: independent or other", count: independents });
  items.push({
    tone: "uncalled",
    label: "Not yet called",
    count: tally.notCalled + tally.runoff,
    hatched: true,
  });
  items.push({ tone: "no-race", label: "No race this year" });
  return items;
};
