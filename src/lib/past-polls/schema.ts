import { z } from "zod";

// The stored shape of public/history/past-polls.json, written by scripts/build-past-polls.ts from
// FiveThirtyEight's raw polls file and read back through this schema. Imports only zod, because
// the build script loads it with Node's type stripping (no path aliases).

const PAST_POLL_OFFICES = ["president", "senate", "governor", "house"] as const;
export type PastPollOffice = (typeof PAST_POLL_OFFICES)[number];

// 538's race types: G general, GS special, R runoff, SR special runoff.
const PAST_RACE_KINDS = ["general", "special", "runoff", "special-runoff"] as const;
export type PastRaceKind = (typeof PAST_RACE_KINDS)[number];

const PartyCodeSchema = z.string().min(1);

const PastPollCandidateSchema = z.object({
  name: z.string().min(1),
  // 538's party code as published ("DEM", "REP", "IND", "LIB", ...).
  party: PartyCodeSchema,
  // Share of the vote in the election, as 538 computed it. Unrounded.
  actual: z.number().min(0).max(100),
});

const PastPollSchema = z.object({
  // 538's question id: one poll can ask several questions (versions of the same matchup).
  id: z.string().min(1),
  pollId: z.string().min(1),
  pollster: z.string().min(1),
  // YYYY-MM-DD, the median day of fieldwork (538 publishes no start or end date).
  date: z.iso.date(),
  // Mode as 538 records it ("Live Phone", "Online Panel"); absent when 538 has none.
  methodology: z.string().min(1).optional(),
  // 538's flag for a poll put out for a party or campaign: "D", "R", "I" and so on.
  partisan: z.string().min(1).optional(),
  // Shares for the two candidates in the race's `candidates` order.
  shares: z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)]),
});
export type PastPoll = z.infer<typeof PastPollSchema>;

const PastPollRaceSchema = z.object({
  // 538's race name, such as 2016_Pres-G_PA.
  race: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  cycle: z.number().int().min(1990).max(2100),
  electionDate: z.iso.date(),
  office: z.enum(PAST_POLL_OFFICES),
  kind: z.enum(PAST_RACE_KINDS),
  // "PA"; "PA-7" for House districts; "M1"/"N2" for Maine and Nebraska districts; "US" nationally.
  location: z.string().min(1),
  // The top two finishers in the election (538's rule; the Democrat first in a D-vs-R race).
  candidates: z.tuple([PastPollCandidateSchema, PastPollCandidateSchema]),
  // Newest first by median field date, then question id.
  polls: z.array(PastPollSchema).min(1),
});
export type PastPollRace = z.infer<typeof PastPollRaceSchema>;

export const PastPollsFileSchema = z.object({
  source: z.object({ commit: z.string().min(7), committed: z.iso.date() }),
  races: z.array(PastPollRaceSchema),
});
export type PastPollsFile = z.infer<typeof PastPollsFileSchema>;
