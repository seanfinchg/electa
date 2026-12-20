import { populationLong } from "@/lib/polls/format.ts";
import type { Poll, PollPopulation } from "@/lib/polls/types.ts";

// Narrowing a race's polls by whom they asked and who ran them. Filters change which polls are
// listed and marked on the chart; Electa's average always follows its own method.

// "none" is a poll that doesn't say whom it asked.
export type PopulationChoice = PollPopulation | "none";

export type PollFilter = { population?: PopulationChoice; pollster?: string };

type Option<T> = { value: T; label: string; count: number };

const POPULATION_ORDER: readonly PopulationChoice[] = ["lv", "rv", "v", "a", "none"];

const populationOf = (poll: Poll): PopulationChoice => poll.population ?? "none";

const populationLabel = (choice: PopulationChoice): string => {
  if (choice === "none") return "Not given";
  const long = populationLong(choice);
  return `${long.charAt(0).toUpperCase()}${long.slice(1)} (${choice.toUpperCase()})`;
};

const countBy = <T>(polls: readonly Poll[], key: (poll: Poll) => T): Map<T, number> => {
  const counts = new Map<T, number>();
  for (const poll of polls) counts.set(key(poll), (counts.get(key(poll)) ?? 0) + 1);
  return counts;
};

// Only populations the race's polls use, in a fixed order (likely voters first).
export const populationOptions = (polls: readonly Poll[]): Option<PopulationChoice>[] => {
  const counts = countBy(polls, populationOf);
  return POPULATION_ORDER.flatMap((value) => {
    const count = counts.get(value);
    return count === undefined ? [] : [{ value, label: populationLabel(value), count }];
  });
};

// Pollsters in alphabetical order, so none is favoured by how often it polls.
export const pollsterOptions = (polls: readonly Poll[]): Option<string>[] =>
  [...countBy(polls, (poll) => poll.pollster)]
    .map(([value, count]) => ({ value, label: value, count }))
    .toSorted((a, b) => a.value.localeCompare(b.value, "en-US"));

export const filterPolls = (polls: readonly Poll[], filter: PollFilter): Poll[] =>
  polls.filter(
    (poll) =>
      (filter.population === undefined || populationOf(poll) === filter.population) &&
      (filter.pollster === undefined || poll.pollster === filter.pollster),
  );

export const isPopulationChoice = (value: unknown): value is PopulationChoice =>
  POPULATION_ORDER.some((choice) => choice === value);
