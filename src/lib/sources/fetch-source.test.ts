import { describe, expect, it } from "vitest";
import { z } from "zod";

import { fetchSource, retryDelayMs, type SourceMeta } from "@/lib/sources/fetch-source.ts";

const source: SourceMeta = { id: "test", name: "Test source", url: "https://example.org" };
const schema = z.object({ seats: z.number() });
const NOW = new Date("2026-11-03T23:00:00Z");

// A fake fetch that replays responses in order and records the requests it saw.
const replay = (...responses: Array<Response | Error>) => {
  const seen: Request[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    seen.push(new Request(input, init));
    const next = responses.shift();
    if (next === undefined) throw new Error("no more responses");
    if (next instanceof Error) throw next;
    return next;
  };
  return { fetchImpl, seen };
};

const json = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" }, ...init });

const run = (fetchImpl: typeof fetch, waits: number[] = []) =>
  fetchSource({
    source,
    url: "https://example.org/api",
    schema,
    userAgent: "Electa/test",
    fetchImpl,
    sleep: async (ms) => {
      waits.push(ms);
    },
    now: () => NOW,
  });

describe("fetchSource", () => {
  it("returns parsed data with the source and fetch time", async () => {
    const { fetchImpl, seen } = replay(json({ seats: 53 }));
    expect(await run(fetchImpl)).toEqual({
      ok: true,
      data: { seats: 53 },
      asOf: "2026-11-03T23:00:00.000Z",
      source,
    });
    expect(seen[0]?.headers.get("User-Agent")).toBe("Electa/test");
  });

  it("reports a schema mismatch instead of returning partial data", async () => {
    const { fetchImpl } = replay(json({ seats: "53" }));
    const result = await run(fetchImpl);
    expect(result).toMatchObject({ ok: false, reason: "schema" });
    expect(result.ok ? "" : result.detail).toContain("seats");
  });

  it("retries 503 and 429, honouring Retry-After, then succeeds", async () => {
    const waits: number[] = [];
    const { fetchImpl } = replay(
      new Response("busy", { status: 503 }),
      new Response("slow down", { status: 429, headers: { "Retry-After": "3" } }),
      json({ seats: 1 }),
    );
    expect(await run(fetchImpl, waits)).toMatchObject({ ok: true, data: { seats: 1 } });
    expect(waits).toEqual([500, 3000]);
  });

  it("gives up after the retries and says it was rate limited", async () => {
    const { fetchImpl } = replay(
      new Response("", { status: 429 }),
      new Response("", { status: 429 }),
      new Response("", { status: 429 }),
    );
    expect(await run(fetchImpl)).toMatchObject({ ok: false, reason: "rate-limited" });
  });

  it("does not retry a 404", async () => {
    const { fetchImpl, seen } = replay(new Response("", { status: 404 }));
    expect(await run(fetchImpl)).toMatchObject({ ok: false, reason: "http", detail: "HTTP 404" });
    expect(seen).toHaveLength(1);
  });

  it("turns network errors and non-JSON bodies into unavailable results", async () => {
    expect(await run(replay(new TypeError("fetch failed")).fetchImpl)).toMatchObject({
      ok: false,
      reason: "network",
    });
    expect(await run(replay(new Response("<html>")).fetchImpl)).toMatchObject({
      ok: false,
      reason: "schema",
    });
  });
});

describe("retryDelayMs", () => {
  it("backs off exponentially without a Retry-After", () => {
    expect([0, 1, 2].map((attempt) => retryDelayMs(null, attempt, NOW))).toEqual([500, 1000, 2000]);
  });

  it("reads seconds and HTTP dates, capped at 30 seconds", () => {
    expect(retryDelayMs("2", 0, NOW)).toBe(2000);
    expect(retryDelayMs("600", 0, NOW)).toBe(30_000);
    expect(retryDelayMs(new Date(NOW.getTime() + 5000).toUTCString(), 0, NOW)).toBe(5000);
  });
});
