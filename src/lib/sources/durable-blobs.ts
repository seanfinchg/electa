import type { DurableCopies } from "@/lib/sources/last-good.ts";

// Saved copies kept in a blob store (Netlify Blobs in production: netlify-copies.ts), fail safe.
// Every call has a time limit, and after any failure the store rests for `restMs`, so a store
// that is missing (local runs, CI, the build, Docker) or down costs one attempt, not one per read.
// Callers then see an empty store and keep the in-memory behaviour.

// The part of @netlify/blobs' Store this uses.
export type BlobStore = {
  get: (key: string, options: { type: "json" }) => Promise<unknown>;
  setJSON: (key: string, value: unknown) => Promise<unknown>;
};

type Logger = { warn: (message: string, fields?: Readonly<Record<string, unknown>>) => void };

type Options = {
  open: () => Promise<BlobStore>;
  logger: Logger;
  // Bumped when a saved type changes shape, so a new deploy never reads an old shape.
  format: string;
  timeoutMs?: number;
  restMs?: number;
  now?: () => number;
};

export const blobCopies = ({
  open,
  logger,
  format,
  timeoutMs = 2000,
  restMs = 5 * 60 * 1000,
  now = Date.now,
}: Options): DurableCopies => {
  let store: Promise<BlobStore> | undefined;
  let restUntil = 0;

  const attempt = async <R>(what: string, key: string, run: (s: BlobStore) => Promise<R>) => {
    if (now() < restUntil) return undefined;
    try {
      store ??= open();
      return await withTimeout(store.then(run), timeoutMs, `${what} took over ${timeoutMs} ms`);
    } catch (error: unknown) {
      store = undefined;
      restUntil = now() + restMs;
      logger.warn("blob store unavailable", {
        what,
        key,
        detail: error instanceof Error ? error.message : String(error),
      });
      return undefined;
    }
  };

  return {
    read: (key) => attempt("read", key, (s) => s.get(`${format}/${key}`, { type: "json" })),
    write: async (key, copy) => {
      await attempt("write", key, (s) => s.setJSON(`${format}/${key}`, copy));
    },
  };
};

const withTimeout = <R>(promise: Promise<R>, ms: number, message: string): Promise<R> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};
