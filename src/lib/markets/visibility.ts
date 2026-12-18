import type { MarketContest } from "@/lib/markets/contests.ts";

const easternDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });

// D-35: from a contest's Election Day (Eastern time), its markets aren't shown, so live prices
// are never read as calls while results come in.
export const marketsHidden = (contest: Pick<MarketContest, "votingDay">, now: Date): boolean =>
  easternDay.format(now) >= contest.votingDay;
