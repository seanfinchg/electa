import "server-only";

import { buildInfo } from "@/env.ts";
import { logger } from "@/lib/logger.ts";
import { blobCopies } from "@/lib/sources/durable-blobs.ts";

// Durable saved copies in Netlify Blobs (DATA-SOURCES "Durable copies", D-47). A site-wide store
// (`getStore`) outlives deploys, which is the point. Production and every other deploy context
// (previews, branch deploys) use separate stores, so a preview never overwrites what the live site
// falls back on. Outside Netlify the package finds no Blobs environment and throws; durable-blobs
// then rests and pages keep the in-memory copies.
//
// Only sources whose terms allow keeping a copy pass this to their store: VoteHub (CC BY 4.0) and
// civicAPI. Polymarket never does (personal licence, D-34).

const STORE =
  buildInfo.context === "production" ? "saved-copies-production" : "saved-copies-preview";

export const netlifyCopies = blobCopies({
  open: async () => {
    const { getStore } = await import("@netlify/blobs");
    return getStore({ name: STORE, consistency: "eventual" });
  },
  logger,
  format: "v1",
});
