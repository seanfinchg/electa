import type { SourceResult } from "@/lib/sources/fetch-source.ts";

// The last good copy of each live read, so a source that fails shows what Electa last had (with
// its own "as of" and a note that it's a saved copy) instead of dropping the section.
//
// Copies live in this server process's memory first: they last while the process is warm, and
// never outlive a deploy. A store may add a durable layer (`durable`, Netlify Blobs in production:
// src/lib/sources/netlify-copies.ts) for sources whose terms allow keeping a copy; it is read when
// memory has none (a cold start) and written at most every `writeEveryMs` per key. A source whose
// licence allows redistribution can also pass a `saved` copy committed to the repo, used last.
// Each copy keeps the source's own "as of", so a page never presents old data as current.

type Copy<T> = { data: T; asOf: string };

type Logger = { warn: (message: string, fields?: Readonly<Record<string, unknown>>) => void };

// A key-value store that outlives the process. Either call may throw or come back empty; the
// store then behaves as if it had memory only.
export type DurableCopies = {
  read: (key: string) => Promise<unknown>;
  write: (key: string, copy: Copy<unknown>) => Promise<void>;
};

type StoreOptions = {
  durable?: DurableCopies;
  // The shortest gap between two durable writes of one key. civicAPI is read every minute; a
  // copy a few minutes old is as useful as a new one when the source is down.
  writeEveryMs?: number;
  now?: () => number;
};

const WRITE_EVERY_MS = 10 * 60 * 1000;

export type LastGoodStore<T> = {
  // Remembers a good result, or answers a failed one with the last good copy when there is one.
  serve: (
    key: string,
    result: SourceResult<T>,
    saved?: () => Promise<Copy<T> | undefined>,
  ) => Promise<SourceResult<T>>;
};

// One store per adapter and data type; keys tell its reads apart (office, contest, ...).
export const lastGoodStore = <T>(logger: Logger, options: StoreOptions = {}): LastGoodStore<T> => {
  const { durable, writeEveryMs = WRITE_EVERY_MS, now = Date.now } = options;
  const copies = new Map<string, Copy<T>>();
  const written = new Map<string, number>();

  const keep = async (key: string, copy: Copy<T>) => {
    copies.set(key, copy);
    if (durable === undefined) return;
    const last = written.get(key);
    if (last !== undefined && now() - last < writeEveryMs) return;
    written.set(key, now());
    try {
      await durable.write(key, copy);
    } catch (error: unknown) {
      logger.warn("durable copy not written", { key, detail: detail(error) });
    }
  };

  return {
    serve: async (
      key: string,
      result: SourceResult<T>,
      saved?: () => Promise<Copy<T> | undefined>,
    ): Promise<SourceResult<T>> => {
      if (result.ok) {
        // A saved copy is never re-saved as fresh: only live reads replace a copy.
        if (result.source.savedCopy === undefined) {
          await keep(key, { data: result.data, asOf: result.asOf });
        }
        return result;
      }
      const copy =
        copies.get(key) ??
        (await readDurable<T>(durable, logger, key, copies)) ??
        (await readSaved(saved, logger, key));
      if (copy === undefined) return result;
      logger.warn("serving last good copy", {
        source: result.source.id,
        key,
        reason: result.reason,
        asOf: copy.asOf,
      });
      return {
        ok: true,
        data: copy.data,
        asOf: copy.asOf,
        source: { ...result.source, savedCopy: { reason: result.reason } },
      };
    },
  };
};

const detail = (error: unknown): string => (error instanceof Error ? error.message : String(error));

// A durable copy was written by an earlier process, maybe an earlier deploy: only its outline is
// checked here. Its data is the type this store writes under the same key, and keys carry a
// format version (src/lib/sources/netlify-copies.ts) bumped when that type changes.
const isCopy = <T>(value: unknown): value is Copy<T> =>
  typeof value === "object" &&
  value !== null &&
  "asOf" in value &&
  typeof value.asOf === "string" &&
  !Number.isNaN(Date.parse(value.asOf)) &&
  "data" in value &&
  value.data !== undefined &&
  value.data !== null;

const readDurable = async <T>(
  durable: DurableCopies | undefined,
  logger: Logger,
  key: string,
  copies: Map<string, Copy<T>>,
): Promise<Copy<T> | undefined> => {
  if (durable === undefined) return undefined;
  try {
    const value = await durable.read(key);
    if (value === undefined || value === null) return undefined;
    if (!isCopy<T>(value)) {
      logger.warn("durable copy unreadable", { key, detail: "not a saved copy" });
      return undefined;
    }
    copies.set(key, value);
    return value;
  } catch (error: unknown) {
    logger.warn("durable copy unreadable", { key, detail: detail(error) });
    return undefined;
  }
};

const readSaved = async <T>(
  saved: (() => Promise<Copy<T> | undefined>) | undefined,
  logger: Logger,
  key: string,
): Promise<Copy<T> | undefined> => {
  if (saved === undefined) return undefined;
  try {
    return await saved();
  } catch (error: unknown) {
    logger.warn("saved copy unreadable", { key, detail: detail(error) });
    return undefined;
  }
};
