import { describe, expect, it } from "vitest";

import { buildLabel } from "@/components/shell/build-label.ts";

const commit = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";

describe("buildLabel", () => {
  it("shows a production release with its short commit linked to GitHub", () => {
    expect(buildLabel({ version: "2026.12.3", commit, context: "production" })).toEqual({
      version: "v2026.12.3",
      commit: {
        short: "a1b2c3d",
        href: `https://github.com/seanfinchg/electa/commit/${commit}`,
      },
      context: undefined,
    });
  });

  it("names the deploy context when it isn't production", () => {
    expect(buildLabel({ version: "2026.12.2+4", commit, context: "deploy-preview" }).context).toBe(
      "preview",
    );
    expect(buildLabel({ version: "0.0.0", commit, context: "branch-deploy" }).context).toBe(
      "branch deploy",
    );
    expect(buildLabel({ version: "0.0.0", commit, context: "local" }).context).toBe("local");
  });

  it("leaves out the commit when the build doesn't know it", () => {
    const label = buildLabel({ version: "unknown", commit: undefined, context: "development" });
    expect(label.version).toBe("unknown");
    expect(label.commit).toBeUndefined();
  });
});
