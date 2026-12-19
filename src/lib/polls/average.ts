import type { AverageInput as Poll, PollPopulation } from "@/lib/polls/types.ts";

// Electa's own poll average (E-24, DECISIONS: poll average method). A plain, published method,
// not a forecast: it says what recent polls found, weighted toward the newest, and nothing more.
//
// 1. The matchup is the one the chart follows (src/lib/polls/trend.ts): the two leading names in
//    the latest poll. Only polls that asked about both count; names must match exactly.
// 2. Campaign internal polls are left out.
// 3. A poll the source lists once per population (likely voters, registered voters, ...) counts
//    once, as the version with the preferred population: LV, then RV, then voters, then adults.
// 4. On any day, the polls that ended in the window (that day and the `windowDays` before it)
//    count, the most recent one per pollster.
// 5. Each counted poll is weighted by its age in days: weight = 0.5 ^ (age / halfLifeDays).
//    Sample size isn't weighted. Each name's average is the weighted mean of its published share.
//    Shares aren't rescaled to 100, so undecided and other candidates stay out of the numbers.
// 6. With fewer than `minPollsters` pollsters in the window, there is no average for that day.
//
// The average is computed on the days polls ended, never on today's date, so it doesn't move
// just because time passes and pages stay static.

export const AVERAGE_METHOD = {
  halfLifeDays: 14,
  windowDays: 60,
  minPollsters: 3,
  populationOrder: ["lv", "rv", "v", "a"],
} as const satisfies {
  halfLifeDays: number;
  windowDays: number;
  minPollsters: number;
  populationOrder: readonly PollPopulation[];
};

type AveragePoint = {
  // YYYY-MM-DD, a day a counted poll ended.
  date: string;
  // Weighted mean share per name, in the order of `PollAverage.candidates`. Unrounded.
  values: readonly number[];
  // The polls behind this point, newest first.
  pollIds: readonly string[];
};

export type PollAverage = {
  candidates: readonly string[];
  // Runs of consecutive days with an average, oldest first. A day without enough pollsters ends a
  // run, so a line drawn from them never bridges a gap.
  segments: readonly (readonly AveragePoint[])[];
  // The average on the day the most recent counted poll ended, if there was one that day.
  latest: AveragePoint | undefined;
};

type Counted = { poll: Poll; shares: readonly number[] };

const DAY_MS = 86_400_000;
const dayOf = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`) / DAY_MS;

const POPULATION_RANK: ReadonlyMap<PollPopulation | undefined, number> = new Map(
  AVERAGE_METHOD.populationOrder.map((population, index) => [population, index]),
);
// A poll that doesn't say whom it asked ranks after every stated population.
const populationRank = (poll: Poll) =>
  POPULATION_RANK.get(poll.population) ?? AVERAGE_METHOD.populationOrder.length;

// Newest first by the last day of fieldwork, then first day, then id, so ties don't depend on
// input order.
const byNewest = (a: Counted, b: Counted) =>
  b.poll.endDate.localeCompare(a.poll.endDate) ||
  b.poll.startDate.localeCompare(a.poll.startDate) ||
  a.poll.id.localeCompare(b.poll.id);

const sharesFor = (poll: Poll, candidates: readonly string[]): number[] | undefined => {
  const shares = candidates.flatMap((name) => {
    const answer = poll.answers.find((a) => a.choice === name);
    return answer === undefined ? [] : [answer.percent];
  });
  return shares.length === candidates.length ? shares : undefined;
};

// Steps 1 to 3: the polls that can count, each once, newest first.
const countablePolls = (polls: readonly Poll[], candidates: readonly string[]): Counted[] => {
  const best = new Map<string, Counted>();
  for (const poll of polls) {
    if (poll.internal) continue;
    const shares = sharesFor(poll, candidates);
    if (shares === undefined) continue;
    const key = `${poll.pollster}\u0000${poll.startDate}\u0000${poll.endDate}`;
    const kept = best.get(key);
    const better =
      kept === undefined ||
      populationRank(poll) < populationRank(kept.poll) ||
      (populationRank(poll) === populationRank(kept.poll) && poll.id < kept.poll.id);
    if (better) best.set(key, { poll, shares });
  }
  return [...best.values()].toSorted(byNewest);
};

// Steps 4 to 6 for one day. `counted` newest first.
const averageOn = (
  counted: readonly Counted[],
  date: string,
  candidateCount: number,
): AveragePoint | undefined => {
  const today = dayOf(date);
  const perPollster = new Map<string, Counted>();
  for (const entry of counted) {
    const age = today - dayOf(entry.poll.endDate);
    if (age < 0 || age > AVERAGE_METHOD.windowDays) continue;
    if (!perPollster.has(entry.poll.pollster)) perPollster.set(entry.poll.pollster, entry);
  }
  if (perPollster.size < AVERAGE_METHOD.minPollsters) return undefined;
  const sums = Array.from({ length: candidateCount }, () => 0);
  let totalWeight = 0;
  for (const entry of perPollster.values()) {
    const age = today - dayOf(entry.poll.endDate);
    const weight = 0.5 ** (age / AVERAGE_METHOD.halfLifeDays);
    totalWeight += weight;
    entry.shares.forEach((share, index) => {
      sums[index] = (sums[index] ?? 0) + weight * share;
    });
  }
  return {
    date,
    values: sums.map((sum) => sum / totalWeight),
    pollIds: [...perPollster.values()].map((entry) => entry.poll.id),
  };
};

// The average on every day a countable poll ended. `polls` in any order.
export const pollAverage = (
  polls: readonly Poll[],
  candidates: readonly string[],
): PollAverage | undefined => {
  if (candidates.length < 2) return undefined;
  const counted = countablePolls(polls, candidates);
  const days = [...new Set(counted.map((entry) => entry.poll.endDate))].toSorted();
  const segments: AveragePoint[][] = [];
  let run: AveragePoint[] = [];
  for (const day of days) {
    const point = averageOn(counted, day, candidates.length);
    if (point === undefined) {
      if (run.length > 0) segments.push(run);
      run = [];
    } else {
      run.push(point);
    }
  }
  if (run.length > 0) segments.push(run);
  if (segments.length === 0) return undefined;
  const lastDay = days.at(-1);
  const latest = segments.at(-1)?.at(-1);
  return { candidates, segments, latest: latest?.date === lastDay ? latest : undefined };
};

// "47.3%": one decimal, because the average is Electa's arithmetic, not a published figure.
export const formatAverage = (value: number): string => `${value.toFixed(1)}%`;
