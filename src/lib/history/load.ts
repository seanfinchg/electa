import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";

import { parseOfficeHistory, type OfficeHistory } from "@/lib/history/history-file.ts";
import type { HistoryOffice } from "@/lib/history/schema.ts";
import { logger } from "@/lib/logger.ts";

// Reads public/history/<office>.json, built from fixed dataset versions by
// scripts/build-history.ts. The files change only with a new build, so the cache never expires.
export const officeHistory = async (office: HistoryOffice): Promise<OfficeHistory> => {
  "use cache";
  cacheLife("max");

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
};
