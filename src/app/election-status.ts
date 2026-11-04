import type { Election } from "@/lib/elections.ts";

export const statusLabel = (election: Election, days: number | undefined): string => {
  if (days === undefined) return election.name;
  if (days === 0) return `Election Day: ${election.name}`;
  if (days === 1) return `${election.name}: tomorrow`;
  if (days > 1) return `${election.name}: in ${days} days`;
  return `${election.name}: results and calls`;
};
