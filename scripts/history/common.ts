// Shared steps for turning a source's candidate rows into stored past elections: combine a
// candidate's ballot lines, keep the candidates worth listing, and work out the Senate class.
// Nothing here guesses a result: winners come from the source, or from the vote count where the
// source records only votes (see each adapter).
import type { PastCandidate, PastElection } from "../../src/lib/history/schema.ts";

export type Party = PastCandidate["party"];

export type CandidateLine = {
  name: string;
  party: Party;
  label: string;
  votes: number | undefined;
  won: boolean;
};

// Candidates under this share of the total are summed into "other votes", which keeps the
// dataset small; the leading two and any winner are always listed.
const LISTED_SHARE = 0.01;

// Rows that hold votes but aren't a candidate: blank write-in tallies, "scattering", "none of
// these candidates" (Nevada) and similar.
const NOT_A_CANDIDATE = /^(|other|scatter(ing)?|blank vote.*|none of (the|these).*|write-?ins?)$/i;

export const isCandidateName = (name: string): boolean => !NOT_A_CANDIDATE.test(name.trim());

const MAJOR: readonly Party[] = ["democratic", "republican"];

// One candidate can appear on several party lines (fusion voting in New York and Connecticut).
// Their votes are summed; the party is the major-party line when there is one.
export const combineLines = (lines: readonly CandidateLine[]): CandidateLine[] => {
  const byName = new Map<string, CandidateLine>();
  for (const line of lines) {
    const key = line.name.trim().toUpperCase();
    const seen = byName.get(key);
    if (seen === undefined) {
      byName.set(key, { ...line, name: line.name.trim() });
      continue;
    }
    const keepSeen = MAJOR.includes(seen.party) || !MAJOR.includes(line.party);
    byName.set(key, {
      name: seen.name,
      party: keepSeen ? seen.party : line.party,
      label: keepSeen ? seen.label : line.label,
      votes:
        seen.votes === undefined && line.votes === undefined
          ? undefined
          : (seen.votes ?? 0) + (line.votes ?? 0),
      won: seen.won || line.won,
    });
  }
  return [...byName.values()].toSorted((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
};

type Listed = { candidates: PastCandidate[]; otherVotes?: number };

const toStored = (line: CandidateLine): PastCandidate => ({
  name: line.name,
  party: line.party,
  label: line.label,
  ...(line.votes === undefined ? {} : { votes: line.votes }),
  ...(line.won ? { won: true as const } : {}),
});

// `sorted` is most votes first; `uncounted` are non-candidate tallies (scattering, blanks).
export const listCandidates = (
  sorted: readonly CandidateLine[],
  uncounted: number,
  totalVotes: number | undefined,
): Listed => {
  const threshold = totalVotes === undefined ? 0 : totalVotes * LISTED_SHARE;
  const listed = sorted.filter(
    (line, index) => index < 2 || line.won || (line.votes ?? 0) >= threshold,
  );
  const otherVotes =
    uncounted +
    sorted
      .filter((line) => !listed.includes(line))
      .reduce((sum, line) => sum + (line.votes ?? 0), 0);
  return { candidates: listed.map(toStored), ...(otherVotes > 0 ? { otherVotes } : {}) };
};

type SenateClass = NonNullable<PastElection["senateClass"]>;

// Regular Senate elections follow a fixed six-year cycle per class: class 1 was elected in 1976,
// class 2 in 1978, class 3 in 1980. Special elections can fall in any year, so the cycle says
// nothing about them.
export const classForRegularYear = (year: number): SenateClass | undefined => {
  if (year % 2 !== 0) return undefined;
  const step = (((year - 1976) % 6) + 6) % 6;
  if (step === 0) return 1;
  if (step === 2) return 2;
  return 3;
};

// A special election held in the same year as the state's regular election fills the state's
// other seat, so its class is the one remaining of the state's two. Otherwise it stays unknown.
export const classForSpecial = (
  stateClasses: ReadonlySet<SenateClass>,
  regularClassThatYear: SenateClass | undefined,
): SenateClass | undefined => {
  if (regularClassThatYear === undefined || stateClasses.size !== 2) return undefined;
  return [...stateClasses].find((senateClass) => senateClass !== regularClassThatYear);
};

// One election and the seat it was for ("PA", "PA-07", "WY-AL").
export type SeatElection = { seat: string; election: PastElection };

const isRegular = (entry: SeatElection) => entry.election.special !== true;

const classOf = (entry: SeatElection): SenateClass | undefined =>
  entry.election.senateClass ??
  (isRegular(entry) ? classForRegularYear(entry.election.year) : undefined);

// Fills in Senate classes the source left out: regular elections from the cycle, specials from
// the state's regular election that year (classForSpecial). Classes a source gives are kept.
export const withSenateClasses = (entries: readonly SeatElection[]): SeatElection[] => {
  const stateClasses = new Map<string, Set<SenateClass>>();
  for (const entry of entries) {
    const senateClass = classOf(entry);
    if (senateClass !== undefined)
      stateClasses.set(entry.seat, (stateClasses.get(entry.seat) ?? new Set()).add(senateClass));
  }
  const specialClass = (entry: SeatElection) => {
    const sameYear = entries.find(
      (other) =>
        other.seat === entry.seat &&
        other.election.year === entry.election.year &&
        isRegular(other),
    );
    return classForSpecial(
      stateClasses.get(entry.seat) ?? new Set(),
      sameYear === undefined ? undefined : classOf(sameYear),
    );
  };
  return entries.map((entry) => {
    const senateClass = classOf(entry) ?? (isRegular(entry) ? undefined : specialClass(entry));
    return senateClass === undefined
      ? entry
      : { seat: entry.seat, election: { ...entry.election, senateClass } };
  });
};

// Newest first; in the same year the regular election before a special one.
export const byNewest = (a: PastElection, b: PastElection): number =>
  b.year - a.year || Number(a.special === true) - Number(b.special === true);

export const titleCase = (label: string): string =>
  label
    .toLowerCase()
    .replaceAll(
      /(^|[\s\-/(])([a-z])/g,
      (_, gap: string, letter: string) => `${gap}${letter.toUpperCase()}`,
    );
