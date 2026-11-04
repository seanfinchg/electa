// The elections Electa covers, with their dates in the time zone US elections are scheduled in.
export type ElectionId = "2026-general";

export type Election = {
  id: ElectionId;
  name: string;
  // Calendar date of Election Day (YYYY-MM-DD). Polls close at different times per state.
  date: string;
};

export const ELECTIONS: Readonly<Record<ElectionId, Election>> = {
  "2026-general": { id: "2026-general", name: "2026 midterm elections", date: "2026-11-03" },
};

const toUtcDay = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`) / 86_400_000;

// Whole days from `now` to Election Day, counted in Eastern time; 0 on the day, negative after.
export const daysUntil = (election: Election, now: Date): number => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
  return Math.round(toUtcDay(election.date) - toUtcDay(today));
};
