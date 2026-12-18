// A small fixed-window rate limiter kept in memory. Per instance only: each server process or
// serverless function instance (on Netlify, one short-lived instance among many) keeps its own
// counts, and they reset when it stops. That blunts a burst against one instance but is not a
// global limit; a global one needs a shared store (Netlify Blobs, Redis) behind the same
// RateLimiter type (DECISIONS D-32).

type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

type RateLimiterOptions = {
  limit: number;
  windowMs: number;
  // Injected for tests; defaults to the platform clock.
  now?: () => number;
  // Clients tracked at once; the oldest windows are dropped first so memory stays bounded.
  maxClients?: number;
};

type Window = { startedAt: number; count: number };

// Async so a shared-store limiter can replace the in-memory one without changing callers.
export type RateLimiter = (client: string) => Promise<RateLimitResult>;

export const createRateLimiter = ({
  limit,
  windowMs,
  now = Date.now,
  maxClients = 10_000,
}: RateLimiterOptions): RateLimiter => {
  const windows = new Map<string, Window>();

  const prune = (at: number) => {
    for (const [client, window] of windows) {
      if (at - window.startedAt >= windowMs) windows.delete(client);
    }
    // Map keeps insertion order, so the first keys are the oldest windows.
    for (const client of windows.keys()) {
      if (windows.size < maxClients) break;
      windows.delete(client);
    }
  };

  const check = (client: string): RateLimitResult => {
    const at = now();
    const current = windows.get(client);
    if (current === undefined || at - current.startedAt >= windowMs) {
      windows.delete(client);
      if (windows.size >= maxClients) prune(at);
      windows.set(client, { startedAt: at, count: 1 });
      return { ok: true };
    }
    if (current.count >= limit) {
      return {
        ok: false,
        retryAfterSeconds: Math.ceil((current.startedAt + windowMs - at) / 1000),
      };
    }
    current.count += 1;
    return { ok: true };
  };

  return (client) => Promise.resolve(check(client));
};

// The visitor's address. Netlify's own client header comes first (its staff call it the only
// client-IP header they stand behind; it isn't in Netlify's docs). Elsewhere, the last
// X-Forwarded-For entry, which the nearest proxy appended (earlier entries are whatever the
// client sent). Behind a CDN that last entry can be the CDN's address, which would put visitors
// in one shared bucket; check the host's header before relying on it. With no proxy in front, a client
// can set these headers itself, so the limit is a courtesy against casual abuse, not a guarantee.
// Requests with no address share one bucket, so they are still limited together.
export const clientKey = (headers: { get: (name: string) => string | null }): string => {
  const netlify = headers.get("x-nf-client-connection-ip")?.trim();
  if (netlify !== undefined && netlify !== "") return netlify;
  const forwarded = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (forwarded !== undefined && forwarded !== "") return forwarded;
  const real = headers.get("x-real-ip")?.trim();
  return real === undefined || real === "" ? "unknown" : real;
};
