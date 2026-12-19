import { z } from "zod";

// The stored shape of the race-history dataset: one JSON file per office under public/history/,
// written by scripts/build-history.ts and read back through these schemas. This file imports
// only zod, because the build script loads it with Node's type stripping (no path aliases).

export const HISTORY_OFFICES = ["senate", "house", "governor"] as const;
const HistoryOfficeSchema = z.enum(HISTORY_OFFICES);
export type HistoryOffice = z.infer<typeof HistoryOfficeSchema>;

const DatasetIdSchema = z.enum([
  "medsl-senate",
  "medsl-house",
  "cks-candidates",
  "medsl-president",
  "ciftci",
  "ciftci-wikipedia",
]);
export type DatasetId = z.infer<typeof DatasetIdSchema>;

const PastCandidateSchema = z.object({
  // As the source spells it (upper case in both datasets), first name first.
  name: z.string().min(1),
  party: z.enum(["democratic", "republican", "independent", "other"]),
  // The party as the source labels it ("Democratic-Farmer-Labor", "Libertarian").
  label: z.string(),
  // Absent where the source has no count (unopposed races some states don't tabulate).
  votes: z.number().int().nonnegative().optional(),
  won: z.literal(true).optional(),
});
export type PastCandidate = z.infer<typeof PastCandidateSchema>;

// How the source records the result. "runoff-not-included": the general went to a runoff the
// dataset doesn't carry, so no winner is shown. "no-winner": the source names none.
// "primary-not-included": the winner was elected outright in an open primary the dataset doesn't
// carry (Louisiana), so the source names the winner but has no count.
const OutcomeSchema = z.enum([
  "won",
  "unopposed",
  "runoff-not-included",
  "primary-not-included",
  "no-winner",
]);

const PastElectionSchema = z.object({
  year: z.number().int().min(1900).max(2100),
  special: z.literal(true).optional(),
  // Decided in a runoff; the candidates and votes are the runoff's.
  runoff: z.literal(true).optional(),
  // Senate class (1, 2 or 3), when the source gives it or the election cycle fixes it.
  senateClass: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  totalVotes: z.number().int().nonnegative().optional(),
  // Votes for candidates below the listing threshold and scattered write-ins, summed.
  otherVotes: z.number().int().nonnegative().optional(),
  // Most votes first.
  candidates: z.array(PastCandidateSchema),
  outcome: OutcomeSchema,
  source: DatasetIdSchema,
  // Who published the figures and the page they were read from, when the dataset passes them on
  // for each race (the Elections Archive, whose licence asks to credit each source and link it).
  sourceName: z.string().min(1).optional(),
  sourceUrl: z.url().optional(),
});
export type PastElection = z.infer<typeof PastElectionSchema>;

export const HistoryFileSchema = z.object({
  office: HistoryOfficeSchema,
  // Seat id → elections, newest first. "PA" for statewide offices, "PA-07" or "WY-AL" for House
  // seats numbered as in the year of each election.
  seats: z.record(z.string(), z.array(PastElectionSchema)),
});

// A published dataset Electa builds from. Shown next to every past result in place of an
// "updated" time: the data is fixed at the version named here.
export type DatasetSource = {
  id: DatasetId;
  // Who published it, as credited on screen.
  publisher: string;
  title: string;
  version: string;
  // Release date of that version (YYYY-MM-DD).
  released: string;
  licence: string;
  url: string;
  // Dataverse file id of the file the build reads, pinned to that version, and the form it is
  // read in: the uploaded CSV, or Dataverse's tab-separated export (when the upload is Stata).
  // Absent for a dataset the build reads from a snapshot committed to the repo (data/).
  fileId?: number;
  format?: "csv" | "tab";
  // Where the build fetches the file instead, when Dataverse gates it behind a guestbook form: a
  // CC0 copy of the same version, pinned to a commit and checked against its SHA-256.
  mirror?: { url: string; sha256: string; note: string };
};
