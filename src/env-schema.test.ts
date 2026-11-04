import { describe, expect, it } from "vitest";

import { parseEnv } from "@/env-schema.ts";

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
