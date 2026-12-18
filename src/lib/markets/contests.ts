// The contests Electa shows prediction markets for (D-34). Each source's markets are tied to one
// of these by a reviewed table in that source's adapter, never by matching names.

type MarketContestGroup = "2028-president" | "2028-congress" | "2027-governor";

export type MarketContest = {
  id: string;
  name: string;
  group: MarketContestGroup;
  // Election Day for this contest (YYYY-MM-DD, Eastern time); for Louisiana, the primary. Early
  // and mail voting start before it. From this day on its markets are hidden (D-35).
  votingDay: string;
};

// Dates from state and federal law: the 2028 general election is Tuesday 7 November 2028;
// Kentucky and Mississippi elect governors on Tuesday 2 November 2027; Louisiana's governor
// primary is Saturday 9 October 2027, with any runoff later.
export const MARKET_CONTESTS = [
  {
    id: "2028-president",
    name: "2028 presidential election: winner",
    group: "2028-president",
    votingDay: "2028-11-07",
  },
  {
    id: "2028-president-party",
    name: "2028 presidential election: winning party",
    group: "2028-president",
    votingDay: "2028-11-07",
  },
  {
    id: "2028-nominee-democratic",
    name: "2028 Democratic presidential nominee",
    group: "2028-president",
    votingDay: "2028-11-07",
  },
  {
    id: "2028-nominee-republican",
    name: "2028 Republican presidential nominee",
    group: "2028-president",
    votingDay: "2028-11-07",
  },
  {
    id: "2028-senate-control",
    name: "Senate control after the 2028 elections",
    group: "2028-congress",
    votingDay: "2028-11-07",
  },
  {
    id: "2028-house-control",
    name: "House control after the 2028 elections",
    group: "2028-congress",
    votingDay: "2028-11-07",
  },
  {
    id: "2027-governor-ky",
    name: "2027 Kentucky governor: winning party",
    group: "2027-governor",
    votingDay: "2027-11-02",
  },
  {
    id: "2027-governor-la",
    name: "2027 Louisiana governor: winning party",
    group: "2027-governor",
    votingDay: "2027-10-09",
  },
  {
    id: "2027-governor-ms",
    name: "2027 Mississippi governor: winning party",
    group: "2027-governor",
    votingDay: "2027-11-02",
  },
] as const satisfies readonly MarketContest[];

export type MarketContestId = (typeof MARKET_CONTESTS)[number]["id"];
