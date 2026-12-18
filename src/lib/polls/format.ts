import type { Poll, PollPopulation } from "@/lib/polls/types.ts";

// Text for poll details, so every page words them the same way.

const POPULATION: Readonly<Record<PollPopulation, { short: string; long: string }>> = {
  lv: { short: "LV", long: "likely voters" },
  rv: { short: "RV", long: "registered voters" },
  a: { short: "A", long: "adults" },
  v: { short: "V", long: "voters" },
};

export const populationLong = (population: PollPopulation): string => POPULATION[population].long;

// "1,011 LV", "LV", "1,011", or "Not given".
export const formatSample = (poll: Pick<Poll, "sampleSize" | "population">): string => {
  const size = poll.sampleSize?.toLocaleString("en-US");
  const population = poll.population === undefined ? undefined : POPULATION[poll.population].short;
  const parts = [size, population].filter((part) => part !== undefined);
  return parts.length === 0 ? "Not given" : parts.join(" ");
};

// Dates are calendar days; formatting in UTC keeps them from shifting in any time zone.
const monthDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const at = (ymd: string) => new Date(`${ymd}T00:00:00Z`);

// "Oct 24 – 28, 2026", "Sep 29 – Oct 9, 2026", "Oct 27, 2026", "Dec 30, 2025 – Jan 4, 2026".
export const formatFieldDates = (poll: Pick<Poll, "startDate" | "endDate">): string => {
  const { startDate, endDate } = poll;
  if (startDate === endDate) return fullDate.format(at(endDate));
  const end = fullDate.format(at(endDate));
  if (startDate.slice(0, 4) !== endDate.slice(0, 4))
    return `${fullDate.format(at(startDate))} – ${end}`;
  const sameMonth = startDate.slice(0, 7) === endDate.slice(0, 7);
  const endText = sameMonth ? `${Number(endDate.slice(8))}, ${endDate.slice(0, 4)}` : end;
  return `${monthDay.format(at(startDate))} – ${endText}`;
};

export const formatShortDate = (ymd: string): string => monthDay.format(at(ymd));

// "50", "50.5": shares as the source published them, never rounded to look more precise.
export const formatShare = (percent: number): string => `${percent}%`;

// "±3.1", when the source gives one.
export const formatMarginOfError = (poll: Pick<Poll, "marginOfError">): string | undefined =>
  poll.marginOfError === undefined ? undefined : `±${poll.marginOfError}`;
