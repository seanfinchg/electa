import type { BuildInfo } from "@/env-schema.ts";

export const SOURCE_URL = "https://github.com/seanfinchg/electa";

export type BuildLabel = {
  version: string;
  commit: { short: string; href: string } | undefined;
  // Shown for every build except production, so a preview is never mistaken for the live site.
  context: string | undefined;
};

const contextLabel = (context: string): string | undefined => {
  switch (context) {
    case "production":
      return undefined;
    case "deploy-preview":
      return "preview";
    case "branch-deploy":
      return "branch deploy";
    default:
      return context;
  }
};

// "2026.12.3" reads as "v2026.12.3"; a fallback like "unknown" is shown as is.
export const buildLabel = (info: BuildInfo): BuildLabel => ({
  version: /^\d/.test(info.version) ? `v${info.version}` : info.version,
  commit:
    info.commit === undefined
      ? undefined
      : { short: info.commit.slice(0, 7), href: `${SOURCE_URL}/commit/${info.commit}` },
  context: contextLabel(info.context),
});
