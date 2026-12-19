import { describe, expect, it } from "vitest";

import { parseBuildInfo, parseEnv } from "@/env-schema.ts";

describe("parseEnv", () => {
  it("fills defaults and leaves missing keys undefined", () => {
    const env = parseEnv({});
    expect(env.NODE_ENV).toBe("development");
    expect(env.ELECTA_USER_AGENT).toContain("Electa");
    expect(env.FEC_API_KEY).toBeUndefined();
    expect(env.ELECTA_DATA_DIR).toBe(".data");
  });

  it("treats a blank key as missing rather than as a key", () => {
    expect(parseEnv({ FEC_API_KEY: "  " }).FEC_API_KEY).toBeUndefined();
    expect(parseEnv({ FEC_API_KEY: "abc" }).FEC_API_KEY).toBe("abc");
  });

  it("rejects an unknown NODE_ENV", () => {
    expect(() => parseEnv({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });
});

describe("parseBuildInfo", () => {
  it("keeps the values the build inlined", () => {
    const commit = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";
    expect(parseBuildInfo({ version: "2026.12.3", commit, context: "production" })).toEqual({
      version: "2026.12.3",
      commit,
      context: "production",
    });
  });

  it("falls back when the build inlined nothing", () => {
    expect(parseBuildInfo({ commit: "" })).toEqual({
      version: "unknown",
      commit: undefined,
      context: "development",
    });
  });
});
