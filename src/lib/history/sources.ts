import type { DatasetId, DatasetSource } from "@/lib/history/schema.ts";
import { CKS_CANDIDATES } from "@/lib/sources/cks/source.ts";
import { MEDSL_PRESIDENT, MEDSL_SENATE } from "@/lib/sources/medsl/source.ts";

export const HISTORY_SOURCES: Readonly<Record<DatasetId, DatasetSource>> = {
  "medsl-senate": MEDSL_SENATE,
  "cks-candidates": CKS_CANDIDATES,
  "medsl-president": MEDSL_PRESIDENT,
};

// The datasets behind a list of results, oldest coverage first, each named once.
export const sourcesOf = (results: readonly { source: DatasetId }[]): DatasetSource[] => {
  const ids = new Set(results.map((result) => result.source));
  return (["medsl-senate", "cks-candidates", "medsl-president"] as const)
    .filter((id) => ids.has(id))
    .map((id) => HISTORY_SOURCES[id]);
};
