import { geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlas from "us-atlas/states-albers-10m.json" with { type: "json" };

import { stateByFips } from "@/lib/geo/states.ts";

// SVG path data for every state, from us-atlas (Census cartographic boundaries, pre-projected
// to Albers USA with Alaska and Hawaii inset, 975 × 610). Computed on the server so the browser
// receives plain path strings and no geo library.
export type MapShape = { id: string; name: string; d: string; labelAt: [number, number] };

export const STATE_VIEWBOX = "0 0 975 610";

// The JSON import is untyped; this is the shape us-atlas documents.
type StatesTopology = Topology<{ states: GeometryCollection; nation: GeometryCollection }>;

export const stateShapes = (): MapShape[] => {
  // A structural check instead of a cast: `as` is banned outside tests.
  const topology: unknown = atlas;
  if (!isStatesTopology(topology))
    throw new Error("us-atlas states topology has an unexpected shape");
  // One decimal is sub-pixel at any zoom we allow, and keeps the page small.
  const path = geoPath().digits(1);
  const states = feature(topology, topology.objects.states);
  return states.features.flatMap((shape) => {
    const id = String(shape.id ?? "");
    const info = stateByFips(id);
    const d = path(shape);
    if (info === undefined || d === null) return [];
    const [x, y] = path.centroid(shape);
    return [{ id: info.postal, name: info.name, d, labelAt: [x, y] }];
  });
};

const isStatesTopology = (value: unknown): value is StatesTopology =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  value.type === "Topology" &&
  "objects" in value &&
  typeof value.objects === "object" &&
  value.objects !== null &&
  "states" in value.objects;
