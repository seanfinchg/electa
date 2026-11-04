import { CIVICAPI } from "@/lib/sources/civicapi/source.ts";
import { CKS_CANDIDATES } from "@/lib/sources/cks/source.ts";
import { MEDSL_SENATE } from "@/lib/sources/medsl/source.ts";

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
    id: MEDSL_SENATE.id,
    name: MEDSL_SENATE.publisher,
    url: MEDSL_SENATE.url,
    provides: `Past Senate results, 1976–2004, on each seat's history page (${MEDSL_SENATE.title}, version ${MEDSL_SENATE.version}).`,
    attribution: `${MEDSL_SENATE.publisher}, ${MEDSL_SENATE.title}, Harvard Dataverse (${MEDSL_SENATE.licence}).`,
  },
  {
    id: CKS_CANDIDATES.id,
    name: `${CKS_CANDIDATES.publisher}, ${CKS_CANDIDATES.title}`,
    url: CKS_CANDIDATES.url,
    provides: `Past House, Senate and governor results, 2006–2024, with each race's recorded winner (version ${CKS_CANDIDATES.version}).`,
    attribution: `Jeremiah Cha, Shiro Kuriwaki and James M. Snyder, Jr., ${CKS_CANDIDATES.title}, Harvard Dataverse (${CKS_CANDIDATES.licence}).`,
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
