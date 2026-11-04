import { geoIdentity, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

import type { MapShape } from "@/lib/geo/state-shapes.ts";
import { stateByPostal } from "@/lib/geo/states.ts";

// 2026 congressional districts (built by scripts/build-districts.ts from Census TIGER files into
// public/geo/house-2026.topo.json), fitted into the same 975 × 610 frame as the state map. Pure,
// so it runs in the browser: the page ships the compact TopoJSON once (cached) instead of 435
// path strings twice (HTML and hydration data).
export const HOUSE_GEOMETRY_URL = "/geo/house-2026.topo.json";
export const DISTRICT_VIEWBOX = "0 0 975 610";

export type Bounds = readonly [number, number, number, number];

export type DistrictMap = {
  districts: MapShape[];
  // State borders drawn over the districts, as one path.
  stateBorders: string;
  // Zoom targets: each state's box in the frame, as [x, y, width, height].
  stateBounds: Readonly<Record<string, Bounds>>;
};

type Props = { id?: string; state?: string };
type HouseTopology = Topology<{
  districts: GeometryCollection<Props>;
  states: GeometryCollection<Props>;
}>;

const isHouseTopology = (value: unknown): value is HouseTopology =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  value.type === "Topology" &&
  "objects" in value &&
  typeof value.objects === "object" &&
  value.objects !== null &&
  "districts" in value.objects &&
  "states" in value.objects;

const SUFFIX = ["th", "st", "nd", "rd"];

const ordinal = (n: number) => {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : (SUFFIX[n % 10] ?? "th");
  return `${n}${suffix}`;
};

// "PA-07" → "Pennsylvania's 7th District"; "WY-AL" → "Wyoming at-large".
export const districtName = (id: string): string => {
  const [postal = "", seat = ""] = id.split("-");
  const state = stateByPostal(postal)?.name ?? postal;
  return seat === "AL" ? `${state} at-large` : `${state}'s ${ordinal(Number(seat))} District`;
};

export const buildDistrictMap = (topology: unknown): DistrictMap => {
  if (!isHouseTopology(topology)) throw new Error("house-2026 topology has an unexpected shape");
  const districts = feature(topology, topology.objects.districts);
  const states = feature(topology, topology.objects.states);
  // Projected coordinates are y-up metres; flip and fit them into the frame.
  const projection = geoIdentity()
    .reflectY(true)
    .fitExtent(
      [
        [8, 8],
        [967, 602],
      ],
      states,
    );
  // One decimal is sub-pixel at any zoom we allow, and keeps the page small.
  const path = geoPath(projection).digits(1);

  const shapes = districts.features.flatMap((shape): MapShape[] => {
    const id = shape.properties.id;
    const d = path(shape);
    if (id === undefined || d === null) return [];
    const [x, y] = path.centroid(shape);
    return [{ id, name: districtName(id), d, labelAt: [x, y] }];
  });

  const stateBounds = Object.fromEntries(
    states.features.flatMap((shape): Array<[string, Bounds]> => {
      const postal = shape.properties.state;
      if (postal === undefined) return [];
      const [[x0, y0], [x1, y1]] = path.bounds(shape);
      return [[postal, [x0, y0, x1 - x0, y1 - y0]]];
    }),
  );

  const borders = path(mesh(topology, topology.objects.states, (a, b) => a !== b)) ?? "";
  return {
    districts: shapes.toSorted((a, b) => a.id.localeCompare(b.id)),
    stateBorders: borders,
    stateBounds,
  };
};
