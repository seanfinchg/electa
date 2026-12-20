import "server-only";

import { cacheLife } from "next/cache";

import { env } from "@/env.ts";
import { logger } from "@/lib/logger.ts";
import type { ElectionId } from "@/lib/elections.ts";
import type { Office, OfficeResults } from "@/lib/races/types.ts";
import { recordResults } from "@/lib/results-history/history.ts";
import { CIVICAPI } from "@/lib/sources/civicapi/source.ts";
import { mapAggregateRace, mapSeats } from "@/lib/sources/civicapi/map.ts";
import { CivicRaceSchema } from "@/lib/sources/civicapi/schema.ts";
import { fetchSource, unavailable, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { lastGoodStore } from "@/lib/sources/last-good.ts";
import { netlifyCopies } from "@/lib/sources/netlify-copies.ts";

// Last good copies of these reads (src/lib/sources/last-good.ts), in memory and in Netlify Blobs
// (D-47). Written at most every 10 minutes per office, though the source is read every minute.
const lastGood = lastGoodStore<OfficeResults>(logger, { durable: netlifyCopies });

// civicAPI's national aggregate race ids for each office, found with its race search
// (`/api/v2/race/search?query=United States Senate&country=US`, "United States Governors", and
// the House aggregate). See docs/memory/topics/data-sources-research.md.
const AGGREGATE_RACE_IDS: Readonly<Record<ElectionId, Partial<Record<Office, number>>>> = {
  "2026-general": { senate: 87528, house: 87524, governor: 87535 },
};

export const civicRaces = async (
  election: ElectionId,
  office: Office,
): Promise<SourceResult<OfficeResults>> => {
  "use cache";
  // The source refreshes every 5–10 s but is easily overloaded; a minute is fresh enough for a
  // map and keeps Electa a polite client.
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  // When civicAPI fails, the last good copy (memory, then Blobs). Nothing is committed: civicAPI's
  // terms say nothing about redistributing its data.
  return lastGood.serve(`${CIVICAPI.id}:${election}:${office}`, await readRaces(election, office));
};

const readRaces = async (
  election: ElectionId,
  office: Office,
): Promise<SourceResult<OfficeResults>> => {
  const id = AGGREGATE_RACE_IDS[election][office];
  if (id === undefined)
    return unavailable(CIVICAPI, "not-configured", `No civicAPI race id for ${office}`);

  const result = await fetchSource({
    source: CIVICAPI,
    url: `https://civicapi.org/api/v2/race/${id}`,
    schema: CivicRaceSchema,
    userAgent: env.ELECTA_USER_AGENT,
    timeoutMs: 20_000,
  });
  if (!result.ok) {
    logger.warn("source unavailable", {
      source: CIVICAPI.id,
      office,
      reason: result.reason,
      detail: result.detail,
    });
    return result;
  }
  if (result.data.test_data) return unavailable(CIVICAPI, "schema", "Source is serving test data");
  if (result.data.skippedRegions.length > 0) {
    // Those races are left out (shown as missing), and the rest of the office still renders.
    logger.warn("source regions skipped", {
      source: CIVICAPI.id,
      office,
      regions: result.data.skippedRegions.join(", "),
    });
  }
  const races = mapAggregateRace(result.data, { election, office });
  // The source's own update time, not ours: it's what the "as of" should say.
  const asOf = result.data.last_updated;
  // Every fresh read is kept, so race pages can chart the count and the dashboard can say when
  // each call first appeared (E-20). Not awaited: writing ~435 House snapshots took over two
  // minutes during a build, past Next.js's limit for a "use cache" prerender, and a page should
  // never wait on the store. recordResults logs its own failures and never rejects.
  void recordResults({ election, office, races, asOf });
  return {
    ok: true,
    data: { races, seats: mapSeats(result.data) },
    asOf,
    source: CIVICAPI,
  };
};
