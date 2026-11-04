// What a live indicator says about the data on a page that reads several feeds: whether they
// answered, and how long since the newest of them changed.

// One section's data: the source answered with data as of `asOf`, or it didn't.
export type LiveFeed = { label: string } & ({ ok: true; asOf: string } | { ok: false });

export type LiveStatus =
  | { kind: "live"; updatedAt: string }
  // Every source answered, but none has changed for a while: counting may have paused, or the
  // source may have stopped updating. The page says which time it has.
  | { kind: "stale"; updatedAt: string }
  | { kind: "partial"; updatedAt: string; failed: readonly string[] }
  | { kind: "down"; failed: readonly string[] };

// civicAPI updates every 5–10 s while votes are counted and Electa re-reads it every minute, so
// ten minutes without a change means the data isn't moving.
export const STALE_AFTER_MS = 10 * 60_000;

const newest = (times: readonly string[]): string | undefined =>
  times.toSorted((a, b) => Date.parse(b) - Date.parse(a))[0];

// `now` is undefined on the server, where the page can't know the visitor's clock: staleness is
// only judged in the browser.
export const liveStatus = (feeds: readonly LiveFeed[], now: Date | undefined): LiveStatus => {
  const failed = feeds.flatMap((feed) => (feed.ok ? [] : [feed.label]));
  const updatedAt = newest(feeds.flatMap((feed) => (feed.ok ? [feed.asOf] : [])));
  if (updatedAt === undefined) return { kind: "down", failed };
  if (failed.length > 0) return { kind: "partial", updatedAt, failed };
  const age = now === undefined ? 0 : now.getTime() - Date.parse(updatedAt);
  return age >= STALE_AFTER_MS ? { kind: "stale", updatedAt } : { kind: "live", updatedAt };
};
