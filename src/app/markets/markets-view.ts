import type { ContestMarkets } from "@/lib/markets/load.ts";

type Group = ContestMarkets["contest"]["group"];

// Page sections, in the order the elections happen within each cycle's headline races.
const GROUP_TITLE: Readonly<Record<Group, string>> = {
  "2028-president": "2028 presidential election",
  "2028-congress": "2028 Congress",
  "2027-governor": "2027 governor races",
};

const GROUP_ORDER: readonly Group[] = ["2028-president", "2028-congress", "2027-governor"];

export type ContestGroup = { group: Group; title: string; contests: readonly ContestMarkets[] };

export const groupContests = (contests: readonly ContestMarkets[]): readonly ContestGroup[] =>
  GROUP_ORDER.map((group) => ({
    group,
    title: GROUP_TITLE[group],
    contests: contests.filter((entry) => entry.contest.group === group),
  })).filter((entry) => entry.contests.length > 0);
