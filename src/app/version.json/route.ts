import { SOURCE_URL } from "@/components/shell/build-label.ts";
import { buildInfo } from "@/env.ts";

// Which build is live, for checking a deploy. Fixed at build time, so it is prerendered.
export const GET = () =>
  Response.json({
    version: buildInfo.version,
    commit: buildInfo.commit ?? null,
    context: buildInfo.context,
    source: SOURCE_URL,
  });
