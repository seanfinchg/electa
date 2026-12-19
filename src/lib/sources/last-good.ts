import type { SourceResult } from "@/lib/sources/fetch-source.ts";

// The last good copy of each live read, so a source that fails shows what Electa last had (with
// its own "as of" and a note that it's a saved copy) instead of dropping the section.
//
// Copies live in this server process's memory: they last while the process is warm, and never
// outlive a deploy. A source whose licence allows redistribution can also pass a `saved` copy
// committed to the repo, used when memory has none (a cold start). Each copy keeps the source's
// own "as of", so a page never presents old data as current.

type Copy<T> = { data: T; asOf: string };

type Logger = { warn: (message: string, fields?: Readonly<Record<string, unknown>>) => void };

export type LastGoodStore<T> = {
  // Remembers a good result, or answers a failed one with the last good copy when there is one.
  serve: (
    key: string,
    result: SourceResult<T>,
    saved?: () => Promise<Copy<T> | undefined>,
  ) => Promise<SourceResult<T>>;
};

// One store per adapter and data type; keys tell its reads apart (office, contest, ...).
export const lastGoodStore = <T>(logger: Logger): LastGoodStore<T> => {
  const copies = new Map<string, Copy<T>>();
  return {
    serve: async (
      key: string,
      result: SourceResult<T>,
      saved?: () => Promise<Copy<T> | undefined>,
    ): Promise<SourceResult<T>> => {
      if (result.ok) {
        // A saved copy is never re-saved as fresh: only live reads replace a copy.
        if (result.source.savedCopy === undefined) {
          copies.set(key, { data: result.data, asOf: result.asOf });
        }
        return result;
      }
      const copy = copies.get(key) ?? (await readSaved(saved, logger, key));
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

const readSaved = async <T>(
  saved: (() => Promise<Copy<T> | undefined>) | undefined,
  logger: Logger,
  key: string,
): Promise<Copy<T> | undefined> => {
  if (saved === undefined) return undefined;
  try {
    return await saved();
  } catch (error: unknown) {
    logger.warn("saved copy unreadable", {
      key,
      detail: error instanceof Error ? error.message : String(error),
    });
    return undefined;
  }
};
