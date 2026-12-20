import { describe, expect, it } from "vitest";

import type { SourceMeta, SourceResult } from "@/lib/sources/fetch-source.ts";
import { lastGoodStore, type DurableCopies } from "@/lib/sources/last-good.ts";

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

const committed = async () => ({ data: "committed", asOf: "2026-12-01T00:00:00Z" });

// An in-memory stand-in for Netlify Blobs that records writes.
const fakeDurable = (initial: Record<string, unknown> = {}) => {
  const values = new Map<string, unknown>(Object.entries(initial));
  const writes: string[] = [];
  const durable: DurableCopies = {
    read: async (key) => values.get(key),
    write: async (key, copy) => {
      writes.push(key);
      values.set(key, copy);
    },
  };
  return { durable, values, writes };
};

describe("lastGoodStore with a durable layer", () => {
  it("serves a copy an earlier process wrote when memory has none", async () => {
    const { durable } = fakeDurable({ k: { data: "durable", asOf: "2026-12-18T10:00:00Z" } });
    const store = lastGoodStore<string>({ warn: () => {} }, { durable });
    expect(await store.serve("k", failed)).toMatchObject({
      ok: true,
      data: "durable",
      asOf: "2026-12-18T10:00:00Z",
      source: { savedCopy: { reason: "http" } },
    });
  });

  it("reads memory first, then the durable copy, then the committed one", async () => {
    const { durable } = fakeDurable({ k: { data: "durable", asOf: "2026-12-18T10:00:00Z" } });
    const store = lastGoodStore<string>({ warn: () => {} }, { durable });
    expect(await store.serve("k", failed, committed)).toMatchObject({ data: "durable" });
    expect(await store.serve("other", failed, committed)).toMatchObject({ data: "committed" });
    await store.serve("k", good("memory", "2026-12-19T10:00:00Z"));
    expect(await store.serve("k", failed, committed)).toMatchObject({ data: "memory" });
  });

  it("writes a live read, then at most once per gap for each key", async () => {
    let clock = 0;
    const { durable, values, writes } = fakeDurable();
    const store = lastGoodStore<string>(
      { warn: () => {} },
      { durable, writeEveryMs: 1000, now: () => clock },
    );
    await store.serve("k", good("a", "2026-12-19T10:00:00Z"));
    clock = 500;
    await store.serve("k", good("b", "2026-12-19T10:00:30Z"));
    await store.serve("j", good("c", "2026-12-19T10:00:30Z"));
    clock = 1500;
    await store.serve("k", good("d", "2026-12-19T10:01:00Z"));
    expect(writes).toEqual(["k", "j", "k"]);
    expect(values.get("k")).toEqual({ data: "d", asOf: "2026-12-19T10:01:00Z" });
  });

  it("never writes a saved copy back as fresh", async () => {
    const { durable, writes } = fakeDurable();
    const store = lastGoodStore<string>({ warn: () => {} }, { durable });
    await store.serve("k", {
      ok: true,
      data: "old",
      asOf: "2026-12-01T00:00:00Z",
      source: { ...SOURCE, savedCopy: { reason: "timeout" } },
    });
    expect(writes).toEqual([]);
  });

  it("behaves like memory only when the durable layer fails or holds something else", async () => {
    const warnings: string[] = [];
    const broken: DurableCopies = {
      read: async () => {
        throw new Error("store down");
      },
      write: async () => {
        throw new Error("store down");
      },
    };
    const store = lastGoodStore<string>({ warn: (m) => warnings.push(m) }, { durable: broken });
    const fresh = good("fresh", "2026-12-19T10:00:00Z");
    expect(await store.serve("k", fresh)).toBe(fresh);
    expect(await store.serve("other", failed)).toBe(failed);

    const odd = lastGoodStore<string>(
      { warn: (m) => warnings.push(m) },
      { durable: fakeDurable({ k: { data: "x", asOf: "not a date" } }).durable },
    );
    expect(await odd.serve("k", failed)).toBe(failed);
    expect(warnings).toEqual([
      "durable copy not written",
      "durable copy unreadable",
      "durable copy unreadable",
    ]);
  });
});
