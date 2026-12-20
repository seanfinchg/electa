import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

// Polymarket grants a personal licence (D-34): its copies stay in memory and never go to a store
// that outlives the process (D-47). This guards the adapters against a well-meant change.
const ADAPTERS = ["markets.ts", "history.ts"];

describe("Polymarket saved copies", () => {
  it.each(ADAPTERS)("%s keeps no durable copy", (file) => {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    expect(source).not.toMatch(/netlify-copies|durable|@netlify\/blobs/);
  });
});
