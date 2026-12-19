import type { MarketContestId } from "@/lib/markets/contests.ts";
import type { Party } from "@/lib/races/types.ts";

export type PolymarketMapping = {
  contest: MarketContestId;
  // Both are checked against the response, so a reused or renamed event is caught.
  eventId: string;
  slug: string;
  // For party markets: each outcome label as Polymarket words it, and the party it names.
  // Candidate markets leave this out: the source gives no party, so none is shown.
  parties?: Readonly<Record<string, Party>>;
};

// Reviewed by hand against the Gamma API on 2026-12-18: each event's title, rules and outcomes
// were read and tied to one Electa contest. Nothing is matched by name at run time; an event
// that isn't listed here isn't shown. Add or change a row only after reading the event.
export const POLYMARKET_EVENTS: readonly PolymarketMapping[] = [
  { contest: "2028-president", eventId: "31552", slug: "presidential-election-winner-2028" },
  {
    contest: "2028-president-party",
    eventId: "33228",
    slug: "which-party-wins-2028-us-presidential-election",
    parties: { Democratic: "democratic", Republican: "republican" },
  },
  {
    contest: "2028-nominee-democratic",
    eventId: "30829",
    slug: "democratic-presidential-nominee-2028",
  },
  {
    contest: "2028-nominee-republican",
    eventId: "31875",
    slug: "republican-presidential-nominee-2028",
  },
  {
    contest: "2028-senate-control",
    eventId: "1284996",
    slug: "which-party-will-win-the-senate-in-2028",
    parties: { "Democratic Party": "democratic", "Republican Party": "republican" },
  },
  {
    contest: "2028-house-control",
    eventId: "1278678",
    slug: "which-party-will-win-the-house-in-2028",
    parties: { "Democratic Party": "democratic", "Republican Party": "republican" },
  },
  {
    contest: "2027-governor-ky",
    eventId: "798143",
    slug: "kentucky-governor-election-winner-2027-20260803161502425",
    parties: { Democrat: "democratic", Republican: "republican" },
  },
  {
    contest: "2027-governor-la",
    eventId: "1360224",
    slug: "2027-louisiana-governor-election-winner",
    parties: { "Democratic Party": "democratic", "Republican Party": "republican" },
  },
  {
    contest: "2027-governor-ms",
    eventId: "1360165",
    slug: "2027-mississippi-governor-election-winner",
    parties: { "Democratic Party": "democratic", "Republican Party": "republican" },
  },
];
