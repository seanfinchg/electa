import type { DatasetId, DatasetSource, HistoryOffice } from "@/lib/history/schema.ts";
import { CIFTCI_GOVERNOR, CIFTCI_WIKIPEDIA } from "@/lib/sources/ciftci/source.ts";
import { CKS_CANDIDATES } from "@/lib/sources/cks/source.ts";
import { MEDSL_HOUSE, MEDSL_PRESIDENT, MEDSL_SENATE } from "@/lib/sources/medsl/source.ts";

export const HISTORY_SOURCES: Readonly<Record<DatasetId, DatasetSource>> = {
  "medsl-senate": MEDSL_SENATE,
  "medsl-house": MEDSL_HOUSE,
  "cks-candidates": CKS_CANDIDATES,
  "medsl-president": MEDSL_PRESIDENT,
  ciftci: CIFTCI_GOVERNOR,
  "ciftci-wikipedia": CIFTCI_WIKIPEDIA,
};

// The datasets behind a list of results, oldest coverage first, each named once.
export const sourcesOf = (results: readonly { source: DatasetId }[]): DatasetSource[] => {
  const ids = new Set(results.map((result) => result.source));
  return (
    [
      "medsl-senate",
      "medsl-house",
      "ciftci",
      "ciftci-wikipedia",
      "cks-candidates",
      "medsl-president",
    ] as const
  )
    .filter((id) => ids.has(id))
    .map((id) => HISTORY_SOURCES[id]);
};

// The dataset with each office's oldest results, named when its history file can't be read.
export const OLDEST_SOURCE: Readonly<Record<HistoryOffice, DatasetSource>> = {
  senate: MEDSL_SENATE,
  house: MEDSL_HOUSE,
  governor: CIFTCI_GOVERNOR,
};
