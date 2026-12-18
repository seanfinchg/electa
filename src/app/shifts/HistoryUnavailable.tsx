import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import type { HistoryOffice } from "@/lib/history/schema.ts";
import { HISTORY_SOURCES } from "@/lib/history/sources.ts";

// Shown in place of a shift view when the office's history file is missing or fails its schema.
export const HistoryUnavailable = ({
  office,
  reason,
}: {
  office: HistoryOffice;
  reason: "missing" | "schema";
}) => {
  const source =
    office === "senate" ? HISTORY_SOURCES["medsl-senate"] : HISTORY_SOURCES["cks-candidates"];
  return (
    <SourceUnavailable
      source={{ id: source.id, name: source.publisher, url: source.url }}
      reason={reason === "schema" ? "schema" : "not-configured"}
    />
  );
};
