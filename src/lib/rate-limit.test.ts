import { describe, expect, it } from "vitest";

import { clientKey, createRateLimiter } from "@/lib/rate-limit.ts";

const clock = () => {
  let at = 0;
  return { now: () => at, advance: (ms: number) => (at += ms) };
};

describe("createRateLimiter", () => {
  it("allows requests up to the limit, then refuses with the seconds to wait", async () => {
    const time = clock();
    const check = createRateLimiter({ limit: 2, windowMs: 60_000, now: time.now });
    expect(await check("a")).toEqual({ ok: true });
    expect(await check("a")).toEqual({ ok: true });
    time.advance(15_000);
    expect(await check("a")).toEqual({ ok: false, retryAfterSeconds: 45 });
  });

  it("counts each client separately", async () => {
    const check = createRateLimiter({ limit: 1, windowMs: 60_000, now: clock().now });
    expect(await check("a")).toEqual({ ok: true });
    expect(await check("b")).toEqual({ ok: true });
    expect((await check("a")).ok).toBe(false);
  });

  it("starts a fresh window once the last one has passed", async () => {
    const time = clock();
    const check = createRateLimiter({ limit: 1, windowMs: 60_000, now: time.now });
    await check("a");
    time.advance(60_000);
    expect(await check("a")).toEqual({ ok: true });
  });

  it("forgets the oldest clients rather than growing without bound", async () => {
    const time = clock();
    const check = createRateLimiter({ limit: 1, windowMs: 60_000, now: time.now, maxClients: 2 });
    await check("a");
    time.advance(1);
    await check("b");
    time.advance(1);
    await check("c");
    expect(await check("a")).toEqual({ ok: true });
  });
});

describe("clientKey", () => {
  it("prefers Netlify's client connection header", () => {
    expect(
      clientKey(
        new Headers({ "x-nf-client-connection-ip": "192.0.2.7", "x-forwarded-for": "203.0.113.9" }),
      ),
    ).toBe("192.0.2.7");
  });

  it("uses the address the nearest proxy appended to X-Forwarded-For", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "6.6.6.6, 203.0.113.9" }))).toBe(
      "203.0.113.9",
    );
  });

  it("falls back to X-Real-IP, then to one shared bucket", () => {
    expect(clientKey(new Headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientKey(new Headers({}))).toBe("unknown");
  });
});
