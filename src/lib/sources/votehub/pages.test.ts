import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { mapPolls } from "@/lib/sources/votehub/map.ts";
import { fetchAllPolls, PAGE_SIZE } from "@/lib/sources/votehub/pages.ts";
import type { VoteHubPoll } from "@/lib/sources/votehub/schema.ts";

// A trimmed real page from polling.votehub.com, recorded 2026-12-19 (fixtures/votehub/README.md).
const fixture = JSON.parse(
  readFileSync(
    new URL("../../../../fixtures/votehub/polls-page-us-senator-trimmed.json", import.meta.url),
    "utf8",
  ),
) as { items: VoteHubPoll[]; total: number };

const [template] = fixture.items;
if (template === undefined) throw new Error("fixture has no polls");

const polls = (count: number, from = 0): VoteHubPoll[] =>
  Array.from({ length: count }, (_, index) => ({ ...template, id: `poll-${from + index}` }));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// Answers each request from `pages` by its offset and records the URLs asked for.
const fakeApi = (pages: Record<number, unknown>) => {
  const urls: string[] = [];
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    urls.push(url.toString());
    const body = pages[Number(url.searchParams.get("offset"))];
    return body === undefined ? json({ detail: "Not Found" }, 404) : json(body);
  }) as typeof fetch;
  return { urls, fetchImpl };
};

const options = (fetchImpl: typeof fetch) => ({
  userAgent: "electa-test",
  fetchImpl,
  sleep: async () => {},
});

describe("fetchAllPolls", () => {
  it("reads the recorded page and maps it like the old host's list", async () => {
    const { urls, fetchImpl } = fakeApi({ 0: fixture });
    const result = await fetchAllPolls("us-senator", options(fetchImpl));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toHaveLength(fixture.total);
    expect(urls[0]).toBe(
      `https://polling.votehub.com/polls?poll_type=us-senator&limit=${PAGE_SIZE}&offset=0`,
    );
    const mapped = mapPolls(result.data, { election: "2026-general", office: "senate" });
    expect(mapped.map((poll) => poll.pollster)).toContain(template.pollster);
  });

  it("follows the pages until it has every poll", async () => {
    const { urls, fetchImpl } = fakeApi({
      0: { items: polls(PAGE_SIZE), total: PAGE_SIZE + 210 },
      [PAGE_SIZE]: { items: polls(210, PAGE_SIZE), total: PAGE_SIZE + 210 },
    });
    const result = await fetchAllPolls("governor", options(fetchImpl));
    expect(urls).toHaveLength(2);
    expect(result.ok && result.data.length).toBe(PAGE_SIZE + 210);
  });

  it("treats a short read as unavailable rather than showing part of the list", async () => {
    const { fetchImpl } = fakeApi({ 0: { items: polls(50), total: 124 } });
    const result = await fetchAllPolls("us-senator", options(fetchImpl));
    expect(result).toMatchObject({ ok: false, reason: "schema", detail: "Read 50 of 124 polls" });
  });

  it("counts a poll repeated across pages once", async () => {
    const { fetchImpl } = fakeApi({
      0: { items: polls(PAGE_SIZE), total: PAGE_SIZE + 1 },
      [PAGE_SIZE]: { items: polls(2, PAGE_SIZE - 1), total: PAGE_SIZE + 1 },
    });
    const result = await fetchAllPolls("governor", options(fetchImpl));
    expect(result.ok && result.data.length).toBe(PAGE_SIZE + 1);
  });

  it("passes on a failed page as the source being unavailable", async () => {
    const { fetchImpl } = fakeApi({ 0: { items: polls(PAGE_SIZE), total: PAGE_SIZE + 1 } });
    const result = await fetchAllPolls("governor", options(fetchImpl));
    expect(result).toMatchObject({ ok: false, reason: "http", detail: "HTTP 404" });
  });

  it("reads an empty list as no polls", async () => {
    const { fetchImpl } = fakeApi({ 0: { items: [], total: 0 } });
    const result = await fetchAllPolls("us-representative", options(fetchImpl));
    expect(result.ok && result.data).toEqual([]);
  });
});
