import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";

import { parseOfficeHistory, type OfficeHistory } from "@/lib/history/history-file.ts";
import { parsePresidentHistory, type PresidentHistory } from "@/lib/history/president.ts";
import type { HistoryOffice } from "@/lib/history/schema.ts";
import type { PastResult } from "@/lib/history/seat.ts";
import { logger } from "@/lib/logger.ts";

// Reads public/history/<office>.json, built from fixed dataset versions by
// scripts/build-history.ts. The files change only with a new build, so each is read and parsed
// once per process.
const files = new Map<HistoryOffice, Promise<OfficeHistory>>();
const readOfficeHistory = (office: HistoryOffice): Promise<OfficeHistory> => {
  let file = files.get(office);
  if (file === undefined) {
    file = (async (): Promise<OfficeHistory> => {
      let text: string;
      try {
        text = await readFile(join(process.cwd(), "public", "history", `${office}.json`), "utf8");
      } catch (error) {
        logger.warn("history file unavailable", { office, error: String(error) });
        return { ok: false, reason: "missing" };
      }
      const history = parseOfficeHistory(text, office);
      if (!history.ok) logger.warn("history file failed its schema", { office });
      return history;
    })();
    files.set(office, file);
  }
  return file;
};

// One office's whole history. The cache never expires.
export const officeHistory = async (office: HistoryOffice): Promise<OfficeHistory> => {
  "use cache";
  cacheLife("max");
  return readOfficeHistory(office);
};

export type SeatHistory =
  | { ok: true; results: readonly PastResult[] }
  | { ok: false; reason: "missing" | "schema" };

// One seat's results, empty for a seat the file doesn't have. Seat pages call this, not
// officeHistory: each cached call hands its whole value back, and the whole House file on every
// one of its ~500 seat pages made the build too slow for CI.
export const seatHistory = async (office: HistoryOffice, seat: string): Promise<SeatHistory> => {
  "use cache";
  cacheLife("max");
  const history = await readOfficeHistory(office);
  return history.ok ? { ok: true, results: history.seats[seat] ?? [] } : history;
};

// Only the seats in one state (keys "TX" and "TX-…"), for state pages, for the same reason.
export const stateHistory = async (
  office: HistoryOffice,
  postal: string,
): Promise<OfficeHistory> => {
  "use cache";
  cacheLife("max");
  const history = await readOfficeHistory(office);
  if (!history.ok) return history;
  const inState = (seat: string) => seat === postal || seat.startsWith(`${postal}-`);
  return {
    ok: true,
    seats: Object.fromEntries(Object.entries(history.seats).filter(([seat]) => inState(seat))),
  };
};

// Reads public/history/president.json (E-22), built the same way; never expires either.
export const presidentHistory = async (): Promise<PresidentHistory> => {
  "use cache";
  cacheLife("max");

  let text: string;
  try {
    text = await readFile(join(process.cwd(), "public", "history", "president.json"), "utf8");
  } catch (error) {
    logger.warn("history file unavailable", { office: "president", error: String(error) });
    return { ok: false, reason: "missing" };
  }
  const history = parsePresidentHistory(text);
  if (!history.ok) logger.warn("history file failed its schema", { office: "president" });
  return history;
};
