import { describe, expect, it } from "vitest";

import type { SourceMeta, SourceResult } from "@/lib/sources/fetch-source.ts";
import { lastGoodStore } from "@/lib/sources/last-good.ts";

const SOURCE: SourceMeta = { id: "test", name: "Test source", url: "https://example.org/" };

const good = (data: string, asOf: string): SourceResult<string> => ({
  ok: true,
  data,
  asOf,
  source: SOURCE,
});
const failed: SourceResult<string> = {
  ok: false,
  reason: "http",
  detail: "HTTP 503",
  source: SOURCE,
};

const setup = () => {
  const warnings: string[] = [];
  const store = lastGoodStore<string>({ warn: (message) => warnings.push(message) });
  return { store, warnings };
};

describe("lastGoodStore", () => {
  it("passes a good result through unchanged", async () => {
    const { store } = setup();
    const result = good("fresh", "2026-12-19T10:00:00Z");
    expect(await store.serve("k", result)).toBe(result);
  });

  it("answers a failure with the last good copy, its own date and a saved-copy mark", async () => {
    const { store, warnings } = setup();
    await store.serve("k", good("first", "2026-12-19T09:00:00Z"));
    await store.serve("k", good("second", "2026-12-19T10:00:00Z"));
    expect(await store.serve("k", failed)).toEqual({
      ok: true,
      data: "second",
      asOf: "2026-12-19T10:00:00Z",
      source: { ...SOURCE, savedCopy: { reason: "http" } },
    });
    expect(warnings).toEqual(["serving last good copy"]);
  });

  it("keeps copies apart by key", async () => {
    const { store } = setup();
    await store.serve("senate", good("senate polls", "2026-12-19T10:00:00Z"));
    expect(await store.serve("house", failed)).toBe(failed);
  });

  it("falls back to the committed copy when memory has none", async () => {
    const { store } = setup();
    const result = await store.serve("k", failed, async () => ({
      data: "committed",
      asOf: "2026-12-01T00:00:00Z",
    }));
    expect(result).toMatchObject({ ok: true, data: "committed", asOf: "2026-12-01T00:00:00Z" });
  });

  it("prefers the newer copy in memory over the committed one", async () => {
    const { store } = setup();
    await store.serve("k", good("memory", "2026-12-19T10:00:00Z"));
    const result = await store.serve("k", failed, async () => ({
      data: "committed",
      asOf: "2026-12-01T00:00:00Z",
    }));
    expect(result).toMatchObject({ data: "memory" });
  });

  it("returns the failure when there is no copy, or the committed one can't be read", async () => {
    const { store, warnings } = setup();
    expect(await store.serve("k", failed)).toBe(failed);
    const broken = await store.serve("k", failed, async () => {
      throw new Error("bad file");
    });
    expect(broken).toBe(failed);
    expect(warnings).toEqual(["saved copy unreadable"]);
  });

  it("never stores a saved copy as if it were a fresh read", async () => {
    const { store } = setup();
    const saved: SourceResult<string> = {
      ok: true,
      data: "old",
      asOf: "2026-12-01T00:00:00Z",
      source: { ...SOURCE, savedCopy: { reason: "timeout" } },
    };
    await store.serve("k", saved);
    expect(await store.serve("k", failed)).toBe(failed);
  });
});
