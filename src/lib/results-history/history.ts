import "server-only";

import { cacheLife } from "next/cache";

import { env } from "@/env.ts";
import type { ElectionId } from "@/lib/elections.ts";
import { logger } from "@/lib/logger.ts";
import type { Office } from "@/lib/races/types.ts";
import type { CallIndex, RaceSnapshot } from "@/lib/results-history/snapshot.ts";
import { fileStore, type RecordInput } from "@/lib/results-history/store.ts";

// The app's one results history store, in ELECTA_DATA_DIR. Recording never breaks a page: a
// failed write is logged and the page shows the results it has.

const store = fileStore(env.ELECTA_DATA_DIR, logger);

export const recordResults = async (input: RecordInput): Promise<void> => {
  try {
    await store.record(input);
  } catch (error: unknown) {
    logger.warn("results history not recorded", {
      office: input.office,
      detail: error instanceof Error ? error.message : String(error),
    });
  }
};

export type HistoryResult<T> = { ok: true; data: T } | { ok: false };

const readSafely = async <T>(read: () => Promise<T>, what: string): Promise<HistoryResult<T>> => {
  try {
    return { ok: true, data: await read() };
  } catch (error: unknown) {
    logger.warn("results history unreadable", {
      what,
      detail: error instanceof Error ? error.message : String(error),
    });
    return { ok: false };
  }
};

// Read on the same cadence the results refresh (civicapi/races.ts).
export const raceHistory = async (
  election: ElectionId,
  raceId: string,
): Promise<HistoryResult<RaceSnapshot[]>> => {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  return readSafely(() => store.raceHistory(election, raceId), raceId);
};

export const callIndex = async (
  election: ElectionId,
  office: Office,
): Promise<HistoryResult<CallIndex | undefined>> => {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  return readSafely(() => store.callIndex(election, office), `calls-${office}`);
};
