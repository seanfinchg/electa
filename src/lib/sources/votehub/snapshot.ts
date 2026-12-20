import { z } from "zod";

import { VoteHubPageSchema, type VoteHubPoll } from "./schema.ts";

// The committed VoteHub snapshot (D-48): one file per poll type in ./saved/, built by
// scripts/build-votehub-snapshot.ts and read when memory and Blobs have no copy. Relative imports
// only, so the script can run this file with plain node.

export const SNAPSHOT_POLL_TYPES = ["us-senator", "governor", "us-representative"] as const;

export const VOTEHUB_POLLS_URL = "https://polling.votehub.com/polls";

// Social-media profile hosts: the personal-data gate's list (x.com, twitter.com, bsky.app,
// instagram.com, facebook.com, tiktok.com, linkedin.com, threads.net), subdomains included.
const PROFILE_HOSTS = [
  "x.com",
  "twitter.com",
  "bsky.app",
  "instagram.com",
  "facebook.com",
  "tiktok.com",
  "linkedin.com",
  "threads.net",
];

const isProfileHost = (host: string): boolean =>
  PROFILE_HOSTS.some((profile) => host === profile || host.endsWith(`.${profile}`));

// A release link worth keeping: http(s), and not a social-media account (a script can't tell a
// pollster's account from a person's, so none are kept; the poll still names its pollster).
export const keptReleaseUrl = (url: string | null): string | null => {
  if (url === null) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return isProfileHost(parsed.hostname.toLowerCase()) ? null : url;
  } catch {
    return null;
  }
};

// Only the fields Electa reads (schema.ts), so nothing unchecked rides along.
export const snapshotPoll = (poll: VoteHubPoll) => ({
  id: poll.id,
  poll_type: poll.poll_type,
  subject: poll.subject,
  seat_name: poll.seat_name,
  pollster: poll.pollster,
  sponsors: poll.sponsors,
  start_date: poll.start_date,
  end_date: poll.end_date,
  sample_size: poll.sample_size,
  population: poll.population,
  url: keptReleaseUrl(poll.url),
  internal: poll.internal,
  partisan: poll.partisan,
  answers: poll.answers.map(({ choice, pct }) => ({ choice, pct })),
});

export const SNAPSHOT_CREDIT =
  "Polling data from VoteHub (https://votehub.com), CC BY 4.0 " +
  "(https://creativecommons.org/licenses/by/4.0/). Changed by Electa: only the fields Electa " +
  "uses are kept, and release links to social-media profiles are removed.";

// One snapshot file. `items` and `total` keep the API's page shape.
export const SnapshotFileSchema = VoteHubPageSchema.extend({
  credit: z.string(),
  source: z.string(),
  fetchedAt: z.iso.datetime(),
});
