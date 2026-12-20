import { describe, expect, it } from "vitest";

import governor from "@/lib/sources/votehub/saved/governor.json";
import senate from "@/lib/sources/votehub/saved/us-senator.json";
import house from "@/lib/sources/votehub/saved/us-representative.json";
import { savedPolls } from "@/lib/sources/votehub/saved.ts";
import { keptReleaseUrl, SnapshotFileSchema } from "@/lib/sources/votehub/snapshot.ts";

describe("keptReleaseUrl", () => {
  it.each([
    "https://x.com/someone/status/1",
    "https://twitter.com/someone/status/1",
    "https://mobile.twitter.com/someone",
    "https://bsky.app/profile/someone.bsky.social/post/1",
    "https://www.instagram.com/someone",
    "https://www.facebook.com/someone/posts/1",
    "https://www.linkedin.com/in/someone",
    "https://www.threads.net/@someone",
    "javascript:alert(1)",
    "not a url",
  ])("drops %s", (url) => {
    expect(keptReleaseUrl(url)).toBeNull();
  });

  it.each([
    "https://emersoncollegepolling.com/a-poll/",
    "https://poll.qu.edu/poll-release?releaseid=1",
    "https://globalstrategygroup.app.box.com/s/abc",
    "https://capitolfax.com/2025/09/25/a-poll/",
  ])("keeps a pollster's or outlet's own page: %s", (url) => {
    expect(keptReleaseUrl(url)).toBe(url);
  });

  it("keeps a missing link missing", () => {
    expect(keptReleaseUrl(null)).toBeNull();
  });
});

describe("committed VoteHub snapshot", () => {
  it.each([
    ["us-senator", senate],
    ["governor", governor],
    ["us-representative", house],
  ])("%s parses, credits VoteHub and holds no social-media links", (pollType, file) => {
    const parsed = SnapshotFileSchema.parse(file);
    expect(parsed.items.length).toBe(parsed.total);
    expect(parsed.items.every((poll) => poll.poll_type === pollType)).toBe(true);
    expect(parsed.credit).toMatch(/VoteHub.*CC BY 4\.0/);
    for (const poll of parsed.items) expect(keptReleaseUrl(poll.url)).toBe(poll.url);
  });

  it("maps to a last good copy dated by when it was fetched", async () => {
    const copy = await savedPolls("2026-general", "governor")();
    expect(copy.asOf).toBe(governor.fetchedAt);
    expect(copy.data.length).toBeGreaterThan(0);
  });
});
