import { z } from "zod";

// civicAPI race responses (GET https://civicapi.org/api/v2/race/{id}), as observed on
// 2026-11-04 (fixtures/civicapi/). Only the fields Electa uses are required; the rest pass
// through untouched so new source fields don't break parsing.

const CandidateSchema = z.looseObject({
  name: z.string(),
  party: z.string(),
  votes: z.number().nonnegative().optional(),
  percent: z.number().min(0).max(100).optional(),
  winner: z.boolean().default(false),
  advanced: z.boolean().default(false),
  incumbent: z.boolean().default(false),
});

const RegionSchema = z.looseObject({
  name: z.string(),
  percent_reporting: z.number().min(0).max(100).nullable().optional(),
  candidates: z.array(CandidateSchema),
});

// National aggregate rows ("Democrats", "Republicans") carry `seats`: seats held after this
// election so far, including seats not up this cycle.
const NationalCandidateSchema = z.looseObject({
  name: z.string(),
  party: z.string(),
  seats: z.number().int().nonnegative().optional(),
});

export const CivicRaceSchema = z.looseObject({
  election_name: z.string(),
  candidates: z.array(NationalCandidateSchema).default([]),
  election_date: z.string(),
  test_data: z.boolean().default(false),
  last_updated: z.string(),
  region_results: z.record(z.string(), RegionSchema).default({}),
});

export type CivicRace = z.infer<typeof CivicRaceSchema>;
export type CivicRegion = z.infer<typeof RegionSchema>;
export type CivicCandidate = z.infer<typeof CandidateSchema>;
