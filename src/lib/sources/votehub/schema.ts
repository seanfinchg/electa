import { z } from "zod";

// VoteHub poll responses (GET https://api.votehub.com/polls?poll_type=...), as observed on
// 2026-11-04 (fixtures/votehub/). The live API returns a bare array; its documentation shows
// the array wrapped in `{ polls }` and sample sizes as strings, so both are accepted. Only the
// fields Electa uses are checked; the rest pass through.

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

export const VoteHubPollsSchema = z
  .union([z.array(VoteHubPollSchema), z.looseObject({ polls: z.array(VoteHubPollSchema) })])
  .transform((body) => (Array.isArray(body) ? body : body.polls));

export type VoteHubPoll = z.infer<typeof VoteHubPollSchema>;
