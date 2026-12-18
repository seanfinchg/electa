// The one stated candidate order (.claude/rules/neutrality.md), used by every map, list, tooltip,
// dashboard and race page so a tie never falls back to the source's order: votes counted, most
// first, then alphabetically by name.

export const CANDIDATE_ORDER =
  "Candidates are listed by votes counted, most first; candidates with the same count are listed alphabetically.";

// Alphabetical, the same in every locale and time zone.
export const compareNames = (a: string, b: string): number => a.localeCompare(b, "en-US");

export const orderedCandidates = <C extends { name: string; votes?: number | undefined }>(
  candidates: readonly C[],
): C[] =>
  candidates.toSorted((a, b) => (b.votes ?? 0) - (a.votes ?? 0) || compareNames(a.name, b.name));
