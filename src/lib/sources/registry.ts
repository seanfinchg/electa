import { CIVICAPI } from "@/lib/sources/civicapi/source.ts";
import { VOTEHUB } from "@/lib/sources/votehub/source.ts";

// Every external source Electa reads, as shown on /sources. Keep in step with
// docs/DATA-SOURCES.md: a source is added here when its adapter ships.
export type SourceInfo = {
  id: string;
  name: string;
  url: string;
  provides: string;
  attribution: string;
};

export const SOURCES: readonly SourceInfo[] = [
  {
    ...CIVICAPI,
    provides:
      "Live 2026 Senate and House results and race calls. civicAPI makes calls with its own decision desk and aggregates results from state election offices.",
    attribution: "Results and calls from civicAPI (civicapi.org).",
  },
  {
    ...VOTEHUB,
    provides:
      "Polls for 2026 Senate, governor and House races: pollster, sponsors, fieldwork dates, sample, population, each candidate's share and a link to the original release.",
    attribution: "Polling data from VoteHub (votehub.com), licensed CC BY 4.0.",
  },
  {
    id: "us-atlas",
    name: "us-atlas (US Census Bureau boundaries)",
    url: "https://github.com/topojson/us-atlas",
    provides:
      "State boundaries for the maps, from the Census Bureau's cartographic boundary files.",
    attribution: "Map boundaries: US Census Bureau, via us-atlas (ISC licence).",
  },
];
