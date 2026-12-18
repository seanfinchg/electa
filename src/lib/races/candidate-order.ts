import type { Candidate } from "@/lib/races/types.ts";

export const CANDIDATE_ORDER =
  "Candidates are listed by votes counted, most first; candidates with the same count are listed alphabetically.";

export const orderedCandidates = (candidates: readonly Candidate[]): Candidate[] =>
  candidates.toSorted(
    (a, b) => (b.votes ?? 0) - (a.votes ?? 0) || a.name.localeCompare(b.name, "en-US"),
  );
