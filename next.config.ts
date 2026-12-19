import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants.js";

import { collectBuildInfo } from "./scripts/build-info.ts";

// Applied to every route. The CSP is set once a nonce-based policy is in place (E-1 follow-up);
// until then these headers cover framing, sniffing, referrers and powerful APIs.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const baseConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  poweredByHeader: false,
  reactStrictMode: true,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

// The version, commit and deploy context are read from git and Netlify once, at build time, and
// inlined into the bundle (src/env.ts reads them) so the running site needs no git.
const config = (phase: string): NextConfig => {
  if (phase !== PHASE_PRODUCTION_BUILD && phase !== PHASE_DEVELOPMENT_SERVER) return baseConfig;
  const build = collectBuildInfo(
    process.env,
    phase === PHASE_DEVELOPMENT_SERVER ? "development" : "local",
  );
  return {
    ...baseConfig,
    env: {
      ELECTA_BUILD_VERSION: build.version,
      ELECTA_BUILD_COMMIT: build.commit ?? "",
      ELECTA_BUILD_CONTEXT: build.context,
    },
  };
};

export default config;
