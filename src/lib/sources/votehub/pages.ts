import { fetchSource, unavailable, type SourceResult } from "@/lib/sources/fetch-source.ts";
import { VoteHubPageSchema, type VoteHubPoll } from "@/lib/sources/votehub/schema.ts";
import { VOTEHUB } from "@/lib/sources/votehub/source.ts";

// VoteHub's poll API since December 2026 (api.votehub.com answers 410 Gone and points here).
const VOTEHUB_API = "https://polling.votehub.com";

// The largest page the API serves (a bigger `limit` is a 422). Governor polls ran to 710 on
// 2026-12-19, so an office takes one or two requests.
export const PAGE_SIZE = 500;
// A guard against a source that keeps reporting more: 10 pages is 5,000 polls for one office.
const MAX_PAGES = 10;

type PageOptions = {
  userAgent: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

const pageUrl = (pollType: string, offset: number): string =>
  `${VOTEHUB_API}/polls?poll_type=${encodeURIComponent(pollType)}&limit=${PAGE_SIZE}&offset=${offset}`;

// Every poll of one type, page by page. Without `limit` the API returns only the first 50, which
// would look like a complete list, so a short read is treated as a failure, never shown.
export const fetchAllPolls = async (
  pollType: string,
  options: PageOptions,
): Promise<SourceResult<readonly VoteHubPoll[]>> => {
  const polls = new Map<string, VoteHubPoll>();
  let asOf = "";
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await fetchSource({
      source: VOTEHUB,
      url: pageUrl(pollType, page * PAGE_SIZE),
      schema: VoteHubPageSchema,
      userAgent: options.userAgent,
      timeoutMs: 20_000,
      ...(options.fetchImpl === undefined ? {} : { fetchImpl: options.fetchImpl }),
      ...(options.sleep === undefined ? {} : { sleep: options.sleep }),
    });
    if (!result.ok) return result;
    asOf ||= result.asOf;
    for (const poll of result.data.items) polls.set(poll.id, poll);
    const { total } = result.data;
    if (polls.size >= total || result.data.items.length < PAGE_SIZE) {
      if (polls.size !== total) {
        return unavailable(VOTEHUB, "schema", `Read ${polls.size} of ${total} polls`);
      }
      return { ok: true, data: [...polls.values()], asOf, source: VOTEHUB };
    }
  }
  return unavailable(VOTEHUB, "schema", `More than ${MAX_PAGES} pages of polls`);
};
