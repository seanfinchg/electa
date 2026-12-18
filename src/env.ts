import "server-only";

import { parseEnv } from "@/env-schema.ts";

// Validated server configuration. Import `env` instead of reading process.env anywhere else.
export const env = parseEnv(process.env);
