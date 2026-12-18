import { STATES } from "@/lib/geo/states.ts";
import type { LegendItem, ShapeStyle } from "@/lib/map/style.ts";
import { stateMapStyle, tallyCalls } from "@/lib/races/map-status.ts";
import { shapeIdFor, toDetail, type RaceDetail } from "@/lib/races/race-detail.ts";
import type { Office, Race } from "@/lib/races/types.ts";

// House first: it's the largest set of races and decides control of Congress.
export const MAP_OFFICES = ["house", "senate", "governor"] as const;
export type MapOffice = (typeof MAP_OFFICES)[number];

export const isMapOffice = (value: string): value is MapOffice =>
  MAP_OFFICES.some((office) => office === value);

export const OFFICE_TITLE: Readonly<Record<MapOffice, string>> = {
  house: "House",
  senate: "Senate",
  governor: "Governor",
};

// Seats in the body and the majority, for the seat bar. Senate: the vice president breaks a
// 50–50 tie, which the page explains. Governors have no majority.
export const CHAMBER: Readonly<Record<Office, { size: number; majority?: number; noun: string }>> =
  {
    house: { size: 435, majority: 218, noun: "House" },
    senate: { size: 100, majority: 51, noun: "Senate" },
    governor: { size: 50, noun: "governors' offices" },
  };

const groupByShape = (races: readonly Race[]): Map<string, Race[]> => {
  const groups = new Map<string, Race[]>();
  for (const race of races) {
    const id = shapeIdFor(race);
    groups.set(id, [...(groups.get(id) ?? []), race]);
  }
  return groups;
};

// One style per map shape: states for statewide offices, districts for the House.
export const shapeStyles = (
  races: readonly Race[],
  shapes: ReadonlyArray<{ id: string; name: string }>,
): Record<string, ShapeStyle> => {
  const groups = groupByShape(races);
  return Object.fromEntries(
    shapes.map((shape) => [shape.id, stateMapStyle(shape.name, groups.get(shape.id) ?? [])]),
  );
};

export const stateList = () => STATES.map((state) => ({ id: state.postal, name: state.name }));

export const detailsByShape = (races: readonly Race[]): Record<string, RaceDetail[]> => {
  const details: Record<string, RaceDetail[]> = {};
  for (const race of races) {
    const detail = toDetail(race);
    details[detail.shapeId] = [...(details[detail.shapeId] ?? []), detail];
  }
  return details;
};

export const legendItems = (races: readonly Race[], office: MapOffice): LegendItem[] => {
  const tally = tallyCalls(races);
  const independents = tally.called.independent + tally.called.other;
  const items: LegendItem[] = [
    { tone: "dem", label: "Democratic", count: tally.called.democratic },
    { tone: "rep", label: "Republican", count: tally.called.republican },
  ];
  if (independents > 0) {
    items.push({ tone: "ind", label: "Independent or other", count: independents });
  }
  items.push({
    tone: "uncalled",
    label: "Not yet called",
    count: tally.notCalled + tally.runoff,
    hatched: true,
  });
  if (office !== "house") items.push({ tone: "no-race", label: "No race this year" });
  return items;
};
