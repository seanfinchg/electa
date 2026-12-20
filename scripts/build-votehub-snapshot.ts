// Rebuilds the committed VoteHub snapshot (D-48): src/lib/sources/votehub/saved/<poll type>.json,
// every poll VoteHub lists for each office, with only the fields Electa uses and no release links
// to social-media profiles. VoteHub's data is CC BY 4.0; DATA-SOURCES has the credit.
//
//   pnpm polls:votehub:snapshot        (node scripts/build-votehub-snapshot.ts)
import { writeFileSync } from "node:fs";

import { VoteHubPageSchema, type VoteHubPoll } from "../src/lib/sources/votehub/schema.ts";
import {
  SNAPSHOT_CREDIT,
  SNAPSHOT_POLL_TYPES,
  snapshotPoll,
  VOTEHUB_POLLS_URL,
} from "../src/lib/sources/votehub/snapshot.ts";

const OUT = "src/lib/sources/votehub/saved";
const PAGE = 500;
const USER_AGENT = "Electa snapshot build (+https://electa.seanfinch.com)";

const allPolls = async (pollType: string): Promise<VoteHubPoll[]> => {
  const polls = new Map<string, VoteHubPoll>();
  for (let offset = 0; offset < 10 * PAGE; offset += PAGE) {
    const url = `${VOTEHUB_POLLS_URL}?poll_type=${encodeURIComponent(pollType)}&limit=${PAGE}&offset=${offset}`;
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    const page = VoteHubPageSchema.parse(await response.json());
    for (const poll of page.items) polls.set(poll.id, poll);
    if (polls.size >= page.total || page.items.length < PAGE) {
      if (polls.size !== page.total)
        throw new Error(`${pollType}: read ${polls.size} of ${page.total}`);
      return [...polls.values()];
    }
    // A polite pause between pages.
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${pollType}: more than 10 pages`);
};

for (const pollType of SNAPSHOT_POLL_TYPES) {
  const fetchedAt = new Date().toISOString();
  const items = (await allPolls(pollType))
    .map(snapshotPoll)
    .toSorted((a, b) => a.id.localeCompare(b.id));
  const removed = items.filter((poll) => poll.url === null).length;
  const file = {
    credit: SNAPSHOT_CREDIT,
    source: VOTEHUB_POLLS_URL,
    fetchedAt,
    total: items.length,
    items,
  };
  writeFileSync(`${OUT}/${pollType}.json`, `${JSON.stringify(file, null, 1)}\n`);
  process.stdout.write(`${pollType}: ${items.length} polls, ${removed} without a release link\n`);
}
