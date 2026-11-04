import "server-only";

import { env } from "@/env.ts";
import { logger } from "@/lib/logger.ts";
import { fetchSource, unavailable, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { mapVoterInfo, type VoterInfo } from "@/lib/sources/google-civic/map.ts";
import { VoterInfoSchema } from "@/lib/sources/google-civic/schema.ts";
import { GOOGLE_CIVIC } from "@/lib/sources/google-civic/source.ts";

// Polling places, early-vote sites and drop-off locations for one address. Not cached: the query
// is a visitor's home address, which Electa neither stores nor logs (D-14). Google publishes
// data only in the weeks before an election, so an empty list is normal at other times.
export const voterInfo = async (address: string): Promise<SourceResult<VoterInfo>> => {
  const key = env.GOOGLE_CIVIC_API_KEY;
  if (key === undefined)
    return unavailable(GOOGLE_CIVIC, "not-configured", "GOOGLE_CIVIC_API_KEY is not set");

  const query = new URLSearchParams({ key, address });
  const result = await fetchSource({
    source: GOOGLE_CIVIC,
    url: `https://www.googleapis.com/civicinfo/v2/voterinfo?${query.toString()}`,
    schema: VoterInfoSchema,
    userAgent: env.ELECTA_USER_AGENT,
    timeoutMs: 15_000,
  });
  if (!result.ok) {
    logger.warn("source unavailable", {
      source: GOOGLE_CIVIC.id,
      reason: result.reason,
      detail: result.detail,
    });
    return result;
  }
  return { ...result, data: mapVoterInfo(result.data) };
};
