import { z } from "zod";

// Every source key is optional: without it the matching section shows "source unavailable"
// (or uses its keyless fallback) instead of breaking the app. Key names are listed in
// docs/DATA-SOURCES.md and .env.example.
const optionalKey = z.string().trim().min(1).optional().catch(undefined);

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  ELECTA_USER_AGENT: z
    .string()
    .min(1)
    .default("Electa/0.1 (+https://electa.seanfinch.com; nonpartisan election aggregator)"),
  // Where the results history store keeps its files (DECISIONS D-26). In the container this is a
  // persistent volume; relative paths resolve from the server's working directory.
  ELECTA_DATA_DIR: z.string().trim().min(1).default(".data"),
  FEC_API_KEY: optionalKey,
  CONGRESS_API_KEY: optionalKey,
  GOOGLE_CIVIC_API_KEY: optionalKey,
  OPENSTATES_API_KEY: optionalKey,
});

export type Env = z.infer<typeof EnvSchema>;

export const parseEnv = (source: Readonly<Record<string, string | undefined>>): Env =>
  EnvSchema.parse(source);

// Build details inlined by next.config.ts (scripts/build-info.ts). Missing values (tests, a build
// without git) fall back instead of failing.
const BuildInfoSchema = z.object({
  version: z.string().trim().min(1).catch("unknown"),
  commit: z
    .string()
    .regex(/^[0-9a-f]{40}$/)
    .optional()
    .catch(undefined),
  context: z.string().trim().min(1).catch("development"),
});

export type BuildInfo = z.infer<typeof BuildInfoSchema>;

export const parseBuildInfo = (source: Readonly<Record<string, string | undefined>>): BuildInfo =>
  BuildInfoSchema.parse(source);
