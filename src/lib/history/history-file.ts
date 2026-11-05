import { HistoryFileSchema, type HistoryOffice } from "@/lib/history/schema.ts";
import { toPastResult, type PastResult } from "@/lib/history/seat.ts";

export type OfficeHistory =
  | { ok: true; seats: Readonly<Record<string, readonly PastResult[]>> }
  | { ok: false; reason: "missing" | "schema" };

// Parses one office's history file (the text of public/history/<office>.json). A file that
// isn't valid JSON, fails the schema or is for another office is "schema", never partial data.
export const parseOfficeHistory = (text: string, office: HistoryOffice): OfficeHistory => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: "schema" };
  }
  const parsed = HistoryFileSchema.safeParse(raw);
  if (!parsed.success || parsed.data.office !== office) return { ok: false, reason: "schema" };
  const seats = Object.fromEntries(
    Object.entries(parsed.data.seats).map(([seat, elections]) => [
      seat,
      elections.map(toPastResult),
    ]),
  );
  return { ok: true, seats };
};
