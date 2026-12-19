import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";

import { logger } from "@/lib/logger.ts";
import type { PastPollRace } from "@/lib/past-polls/schema.ts";
import { parsePastPolls, racesWithResultAt, type PastPolls } from "@/lib/past-polls/view.ts";

// Reads public/history/past-polls.json, built from one pinned commit of FiveThirtyEight's data
// archive by scripts/build-past-polls.ts. It changes only with a rebuild, so it is read and
// parsed once per process.
let file: Promise<PastPolls> | undefined;
const readPastPolls = (): Promise<PastPolls> => {
  file ??= (async () => {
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
  })();
  return file;
};

// Every past race. The cache never expires.
export const pastPolls = async (): Promise<PastPolls> => {
  "use cache";
  cacheLife("max");
  return readPastPolls();
};

// Only the races whose result page is `href`. Result pages call this, not pastPolls: each
// cached call hands its whole value back, and the full file on every one of the ~600 result
// pages made the build too slow for CI.
export const pastPollRacesAt = async (href: string): Promise<readonly PastPollRace[]> => {
  "use cache";
  cacheLife("max");
  const polls = await readPastPolls();
  return polls.ok ? racesWithResultAt(polls.races, href) : [];
};
