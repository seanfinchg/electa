import { z } from "zod";

// The stored shape of past presidential results: public/history/president.json, written by
// scripts/build-history.ts. Kept apart from the seat-history files (schema.ts): the presidency
// is one national contest decided by electors, not a seat, and the shift and state pages switch
// over the seat offices only. Imports only zod (loaded by the build script with type stripping).

const StateCandidateSchema = z.object({
  // As the source spells it, first name first.
  name: z.string().min(1),
  party: z.enum(["democratic", "republican", "independent", "other"]),
  label: z.string(),
  votes: z.number().int().nonnegative(),
});
export type StoredStateCandidate = z.infer<typeof StateCandidateSchema>;

const StateResultSchema = z.object({
  totalVotes: z.number().int().nonnegative(),
  // Votes for candidates below the listing threshold, write-ins and scattering, summed.
  otherVotes: z.number().int().nonnegative().optional(),
  // Most votes first.
  candidates: z.array(StateCandidateSchema).min(1),
});
export type StoredStateResult = z.infer<typeof StateResultSchema>;

export const PresidentFileSchema = z.object({
  office: z.literal("president"),
  source: z.literal("medsl-president"),
  // Year → state (USPS, DC included) → that state's popular vote.
  years: z.record(z.string().regex(/^\d{4}$/), z.record(z.string(), StateResultSchema)),
});
export type PresidentFile = z.infer<typeof PresidentFileSchema>;
