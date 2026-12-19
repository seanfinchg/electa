import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { MEDSL_PRESIDENT } from "@/lib/sources/medsl/source.ts";

// Shown in place of presidential results when the history file is missing or fails its schema.
export const PresidentUnavailable = ({ reason }: { reason: "missing" | "schema" }) => (
  <SourceUnavailable
    source={{ id: MEDSL_PRESIDENT.id, name: MEDSL_PRESIDENT.publisher, url: MEDSL_PRESIDENT.url }}
    reason={reason === "schema" ? "schema" : "not-configured"}
  />
);
