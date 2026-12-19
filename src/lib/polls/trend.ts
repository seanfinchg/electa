import type { PollAverage } from "@/lib/polls/average.ts";
import type { AverageInput as Poll } from "@/lib/polls/types.ts";

// Polls over time for one race: each point is one poll's published share, placed at the last day
// of fieldwork. Electa's average (src/lib/polls/average.ts) can be drawn over them as a line.
//
// Early in a cycle a race is polled with hypothetical matchups (other possible nominees), so
// plotting every poll would mix different questions. The chart follows the matchup in the most
// recent poll: its two leading candidates, in every poll that asked about both of them.

type TrendPoint = {
  pollId: string;
  pollster: string;
  // YYYY-MM-DD, the last day of fieldwork.
  date: string;
  // Share per candidate, in the order of `TrendSeries.candidates`.
  shares: readonly number[];
};

export type TrendSeries = {
  candidates: readonly string[];
  // Oldest first.
  points: readonly TrendPoint[];
};

const MIN_POLLS = 2;

// `polls` newest first, as groupByRace gives them.
export const trendSeries = (polls: readonly Poll[]): TrendSeries | undefined => {
  const latest = polls[0];
  const candidates = latest?.answers.slice(0, 2).map((answer) => answer.choice) ?? [];
  if (candidates.length < 2) return undefined;
  const points = polls.flatMap((poll): TrendPoint[] => {
    const shares = candidates.flatMap((name) => {
      const answer = poll.answers.find((a) => a.choice === name);
      return answer === undefined ? [] : [answer.percent];
    });
    if (shares.length !== candidates.length) return [];
    return [{ pollId: poll.id, pollster: poll.pollster, date: poll.endDate, shares }];
  });
  if (points.length < MIN_POLLS) return undefined;
  return { candidates, points: points.toReversed() };
};

export type ChartFrame = { width: number; height: number; pad: number };

type PlacedPoint = TrendPoint & { x: number; ys: readonly number[] };

// One unbroken run of the average: per name, the points of its line.
type PlacedRun = { lines: readonly (readonly { x: number; y: number }[])[] };

export type ChartLayout = {
  points: readonly PlacedPoint[];
  averageRuns: readonly PlacedRun[];
  // Gridlines on whole tens of percent.
  yTicks: readonly { value: number; y: number }[];
  // First and last fieldwork end dates, at the left and right edges.
  xRange: { from: string; to: string };
};

const DAY_MS = 86_400_000;
const dayOf = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`) / DAY_MS;

// Positions in an SVG viewBox of `frame`. The share axis runs from the nearest ten below the
// lowest share to the nearest ten above the highest, so small differences aren't exaggerated.
// The average sits inside that range: it is a weighted mean of the same polls' shares, on days
// those polls ended.
export const layoutTrend = (
  series: TrendSeries,
  frame: ChartFrame,
  average?: PollAverage,
): ChartLayout => {
  const shares = series.points.flatMap((point) => point.shares);
  const low = Math.max(0, Math.floor((Math.min(...shares) - 1) / 10) * 10);
  const high = Math.min(100, Math.ceil((Math.max(...shares) + 1) / 10) * 10);
  const first = series.points[0]?.date ?? "";
  const last = series.points.at(-1)?.date ?? first;
  const span = Math.max(dayOf(last) - dayOf(first), 1);
  const plotWidth = frame.width - 2 * frame.pad;
  const plotHeight = frame.height - 2 * frame.pad;
  const yOf = (value: number) => frame.pad + plotHeight * (1 - (value - low) / (high - low));
  const xOf = (date: string) =>
    series.points.length === 1 || dayOf(last) === dayOf(first)
      ? frame.pad + plotWidth / 2
      : frame.pad + (plotWidth * (dayOf(date) - dayOf(first))) / span;
  const yTicks: { value: number; y: number }[] = [];
  for (let value = low; value <= high; value += 10) yTicks.push({ value, y: yOf(value) });
  return {
    points: series.points.map((point) => ({
      ...point,
      x: xOf(point.date),
      ys: point.shares.map(yOf),
    })),
    averageRuns: (average?.segments ?? []).map((run) => ({
      lines: series.candidates.map((_name, index) =>
        run.map((point) => ({ x: xOf(point.date), y: yOf(point.values[index] ?? 0) })),
      ),
    })),
    yTicks,
    xRange: { from: first, to: last },
  };
};
