import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";

import { logger } from "@/lib/logger.ts";
import { parsePastPolls, type PastPolls } from "@/lib/past-polls/view.ts";

// Reads public/history/past-polls.json, built from one pinned commit of FiveThirtyEight's data
// archive by scripts/build-past-polls.ts. It changes only with a rebuild, so the cache never expires.
export const pastPolls = async (): Promise<PastPolls> => {
  "use cache";
  cacheLife("max");

  let text: string;
  try {
    text = await readFile(join(process.cwd(), "public", "history", "past-polls.json"), "utf8");
  } catch (error) {
    logger.warn("past polls file unavailable", { error: String(error) });
    return { ok: false, reason: "missing" };
  }
  const polls = parsePastPolls(text);
  if (!polls.ok) logger.warn("past polls file failed its schema");
  return polls;
};
