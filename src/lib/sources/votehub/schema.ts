import { z } from "zod";

// VoteHub poll responses. The API moved from api.votehub.com (410 Gone since December 2026) to
// polling.votehub.com, which pages its list as `{ items, total }` (observed 2026-12-19,
// fixtures/votehub/). The old host returned a bare array (recorded 2026-11-04) and its
// documentation showed `{ polls }` with string sample sizes; all three shapes are accepted. Only
// the fields Electa uses are checked; the rest pass through.

const YMD = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// A sample size of 0 is how VoteHub marks one the release didn't state (seen live on a House
// poll, 2026-11-04), so it is read as missing rather than failing the whole list.
const SampleSizeSchema = z
  .union([z.number().int().nonnegative(), z.string().regex(/^\d+$/).transform(Number)])
  .transform((size) => (size === 0 ? null : size));

const AnswerSchema = z.looseObject({
  choice: z.string().trim().min(1),
  pct: z.number().min(0).max(100),
});

const VoteHubPollSchema = z.looseObject({
  id: z.string().min(1),
  poll_type: z.string(),
  subject: z.string(),
  seat_name: z.string().nullable().default(null),
  pollster: z.string().trim().min(1),
  sponsors: z.array(z.string()).default([]),
  start_date: YMD,
  end_date: YMD,
  sample_size: SampleSizeSchema.nullable().default(null),
  population: z.enum(["lv", "rv", "a", "v"]).nullable().default(null),
  url: z.string().nullable().default(null),
  internal: z.boolean().nullable().default(null),
  partisan: z.string().nullable().default(null),
  answers: z.array(AnswerSchema),
});

// One page of GET https://polling.votehub.com/polls: up to `limit` (at most 500) polls, and how
// many match in all.
export const VoteHubPageSchema = z.looseObject({
  items: z.array(VoteHubPollSchema),
  total: z.number().int().nonnegative(),
});

export const VoteHubPollsSchema = z.union([
  z.array(VoteHubPollSchema),
  VoteHubPageSchema.transform((page) => page.items),
  z.looseObject({ polls: z.array(VoteHubPollSchema) }).transform((body) => body.polls),
]);

export type VoteHubPoll = z.infer<typeof VoteHubPollSchema>;
