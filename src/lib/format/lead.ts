// The size of a lead, in points and votes. Points come from the source's rounded shares, so a
// lead of a few dozen votes in a large race can round to "0.0"; that reads as a tie, which it
// isn't. Below a twentieth of a point the label says "under 0.1 points" instead.

const points = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const count = new Intl.NumberFormat("en-US");

const SMALLEST_SHOWN = 0.05;

// "2.4 points", "under 0.1 points" or "tied". A vote count, when known, decides a tie.
export const formatLeadPoints = (leadPoints: number, leadVotes?: number): string => {
  if (leadVotes === 0 || (leadVotes === undefined && leadPoints === 0)) return "tied";
  if (leadPoints < SMALLEST_SHOWN) return "under 0.1 points";
  return `${points.format(leadPoints)} points`;
};

const plural = (votes: number) => (votes === 1 ? "vote" : "votes");

// "Lead: 2.4 points (1,203 votes)", "Lead: under 0.1 points (43 votes)", "Tied on votes counted".
export const formatLead = (leadPoints: number, leadVotes?: number): string => {
  const size = formatLeadPoints(leadPoints, leadVotes);
  if (size === "tied") return leadVotes === undefined ? "Tied" : "Tied on votes counted";
  const votes = leadVotes === undefined ? "" : ` (${count.format(leadVotes)} ${plural(leadVotes)})`;
  return `Lead: ${size}${votes}`;
};
