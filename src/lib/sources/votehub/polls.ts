import "server-only";

import { cacheLife } from "next/cache";

import { env } from "@/env.ts";
import type { ElectionId } from "@/lib/elections.ts";
import { logger } from "@/lib/logger.ts";
import type { Poll } from "@/lib/polls/types.ts";
import type { Office } from "@/lib/races/types.ts";
import { fetchSource, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { mapPolls, POLL_TYPE } from "@/lib/sources/votehub/map.ts";
import { VoteHubPollsSchema } from "@/lib/sources/votehub/schema.ts";
import { VOTEHUB } from "@/lib/sources/votehub/source.ts";

// Every general-election poll VoteHub lists for one office.
export const votehubPolls = async (
  election: ElectionId,
  office: Office,
): Promise<SourceResult<readonly Poll[]>> => {
  "use cache";
  // VoteHub adds polls about daily; hourly keeps Electa current and is a light load on a free
  // API (.claude/rules/data-sources.md: polls hourly).
  cacheLife({ stale: 300, revalidate: 3600, expire: 86_400 });

  const result = await fetchSource({
    source: VOTEHUB,
    url: `https://api.votehub.com/polls?poll_type=${encodeURIComponent(POLL_TYPE[office])}`,
    schema: VoteHubPollsSchema,
    userAgent: env.ELECTA_USER_AGENT,
    timeoutMs: 20_000,
  });
  if (!result.ok) {
    logger.warn("source unavailable", {
      source: VOTEHUB.id,
      office,
      reason: result.reason,
      detail: result.detail,
    });
    return result;
  }
  // VoteHub publishes no feed-wide update time, so "as of" is when Electa fetched the list.
  return { ...result, data: mapPolls(result.data, { election, office }) };
};
