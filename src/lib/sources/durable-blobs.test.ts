import { describe, expect, it } from "vitest";

import { blobCopies, type BlobStore } from "@/lib/sources/durable-blobs.ts";

const memoryStore = () => {
  const values = new Map<string, unknown>();
  const store: BlobStore = {
    get: async (key) => values.get(key) ?? null,
    setJSON: async (key, value) => {
      values.set(key, value);
    },
  };
  return { store, values };
};

const COPY = { data: [1, 2], asOf: "2026-12-19T10:00:00Z" };

describe("blobCopies", () => {
  it("writes and reads copies under a versioned key", async () => {
    const { store, values } = memoryStore();
    const copies = blobCopies({
      open: async () => store,
      logger: { warn: () => {} },
      format: "v1",
    });
    await copies.write("votehub:2026:senate", COPY);
    expect([...values.keys()]).toEqual(["v1/votehub:2026:senate"]);
    expect(await copies.read("votehub:2026:senate")).toEqual(COPY);
  });

  it("reads nothing, once, when there is no Blobs environment, then rests", async () => {
    let clock = 0;
    let opens = 0;
    const warnings: string[] = [];
    const copies = blobCopies({
      open: async () => {
        opens++;
        throw new Error("MissingBlobsEnvironmentError");
      },
      logger: { warn: (message) => warnings.push(message) },
      format: "v1",
      restMs: 1000,
      now: () => clock,
    });
    expect(await copies.read("k")).toBeUndefined();
    await copies.write("k", COPY);
    expect(opens).toBe(1);
    clock = 1001;
    expect(await copies.read("k")).toBeUndefined();
    expect(opens).toBe(2);
    expect(warnings).toEqual(["blob store unavailable", "blob store unavailable"]);
  });

  it("gives up on a call that takes too long", async () => {
    const slow: BlobStore = {
      get: () => new Promise(() => {}),
      setJSON: () => new Promise(() => {}),
    };
    const copies = blobCopies({
      open: async () => slow,
      logger: { warn: () => {} },
      format: "v1",
      timeoutMs: 10,
    });
    expect(await copies.read("k")).toBeUndefined();
  });
});
