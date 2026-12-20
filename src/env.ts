import "server-only";

import { parseBuildInfo, parseEnv } from "@/env-schema.ts";

// Validated server configuration. Import `env` instead of reading process.env anywhere else.
export const env = parseEnv(process.env);

// Each value is read by its literal name so the build can inline it (next.config.ts `env`).
export const buildInfo = parseBuildInfo({
  version: process.env["ELECTA_BUILD_VERSION"],
  commit: process.env["ELECTA_BUILD_COMMIT"],
  context: process.env["ELECTA_BUILD_CONTEXT"],
});
