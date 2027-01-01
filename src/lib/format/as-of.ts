// "As of" labels for source badges. Relative while fresh, then an Eastern-time stamp, so a
// visitor anywhere can tell how current a number is.
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const eastern = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

export const formatAsOf = (asOf: string, now: Date): string => {
  const at = new Date(asOf);
  const age = now.getTime() - at.getTime();
  if (Number.isNaN(age)) return "Update time unknown";
  if (age < MINUTE) return "Updated just now";
  if (age < HOUR) {
    const minutes = Math.floor(age / MINUTE);
    return `Updated ${minutes} min ago`;
  }
  return `Updated ${eastern.format(at)}`;
};

// How long ago, for a line that already shows the update time ("Updated Nov 4, 2:39 AM EST"), so
// the word "Updated" appears once: "just now" or "12 min ago"; nothing after an hour, when the
// time beside it says enough.
export const formatAge = (asOf: string, now: Date): string | undefined => {
  const age = now.getTime() - new Date(asOf).getTime();
  if (Number.isNaN(age) || age >= HOUR) return undefined;
  if (age < MINUTE) return "just now";
  return `${Math.floor(age / MINUTE)} min ago`;
};

// A date and time in Eastern time ("Nov 24, 12:49 PM EST") for every "as of" stamp. The date is
// always shown: a page can be cached or left open for days, so "today" isn't safe to assume.
export const formatTimestamp = (at: string): string => {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? "an unknown time" : eastern.format(date);
};
