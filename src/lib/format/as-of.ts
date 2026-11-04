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
