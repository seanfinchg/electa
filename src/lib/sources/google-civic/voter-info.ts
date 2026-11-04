import "server-only";

import { env } from "@/env.ts";
import { logger } from "@/lib/logger.ts";
import { fetchSource, unavailable, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { mapVoterInfo, type VoterInfo } from "@/lib/sources/google-civic/map.ts";
import { redactAddress } from "@/lib/sources/google-civic/redact.ts";
import { VoterInfoSchema } from "@/lib/sources/google-civic/schema.ts";
import { GOOGLE_CIVIC } from "@/lib/sources/google-civic/source.ts";

// Polling places, early-vote sites and drop-off locations for one address. Not cached: the query
// is a visitor's home address, which Electa neither stores nor logs (D-14): the key travels in a
// header, not the URL, and failure details are logged with the address cut out. Google publishes
// data only in the weeks before an election, so an empty list is normal at other times.
export const voterInfo = async (address: string): Promise<SourceResult<VoterInfo>> => {
  const key = env.GOOGLE_CIVIC_API_KEY;
  if (key === undefined)
    return unavailable(GOOGLE_CIVIC, "not-configured", "GOOGLE_CIVIC_API_KEY is not set");

  const query = new URLSearchParams({ address });
  const result = await fetchSource({
    source: GOOGLE_CIVIC,
    url: `https://www.googleapis.com/civicinfo/v2/voterinfo?${query.toString()}`,
    schema: VoterInfoSchema,
    userAgent: env.ELECTA_USER_AGENT,
    headers: { "X-Goog-Api-Key": key },
    timeoutMs: 15_000,
  });
  if (!result.ok) {
    const detail = redactAddress(result.detail, address);
    logger.warn("source unavailable", { source: GOOGLE_CIVIC.id, reason: result.reason, detail });
    return { ...result, detail };
  }
  return { ...result, data: mapVoterInfo(result.data) };
};
