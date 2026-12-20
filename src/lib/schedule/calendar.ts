import { HOUSE_SEATS_2020 } from "@/lib/schedule/apportionment.ts";
import type { ScheduleSourceId } from "@/lib/schedule/sources.ts";

// The elections after 2026 that Electa knows are coming: which contests are on the ballot and on
// what dates, each fact tied to its source (sources.ts). Contests come before candidates: no
// race here lists anyone until an official candidate list exists, and Electa never fills one in
// from announcements (.claude/rules/neutrality.md).

export type ContestOffice = "president" | "senate" | "governor" | "house";

// "general-if-no-majority": Louisiana's open primary elects anyone with a majority outright;
// the general is held only if no one has one.
export type ContestDateKind =
  | "primary"
  | "primary-runoff"
  | "general"
  | "general-if-no-majority"
  | "general-runoff";

type ContestDate = {
  kind: ContestDateKind;
  // Calendar date (YYYY-MM-DD) in the state's own time zone.
  date: string;
  source: ScheduleSourceId;
};

// "scheduled": an official body set the contest and its dates. "expected": reported by the
// news source named, but not yet published by the state (a vacancy that hasn't happened yet).
type ContestStatus = "scheduled" | "expected";

export type Contest = {
  office: ContestOffice;
  // USPS abbreviation; "US" for the presidency.
  state: string;
  // House only; 0 for at-large seats.
  district?: number;
  special: boolean;
  senateClass?: 1 | 2 | 3;
  status: ContestStatus;
  // Why this seat is up: the seat list or report it comes from.
  basis: ScheduleSourceId;
  dates: readonly ContestDate[];
};

export type UpcomingYear = 2027 | 2028;

export type UpcomingElection = {
  year: UpcomingYear;
  name: string;
  // The general Election Day most contests share (YYYY-MM-DD). Louisiana and runoffs differ;
  // each contest carries its own dates.
  date: string;
  dateSource: ScheduleSourceId;
  contests: readonly Contest[];
};

const general = (date: string, source: ScheduleSourceId): ContestDate => ({
  kind: "general",
  date,
  source,
});

const ELECTION_DAY_2028 = "2028-11-07";
const ELECTION_DAY_2028_DATES = [general(ELECTION_DAY_2028, "us-code-election-day")];

// Class III: every seat whose term ends in January 2029 (senate.gov). The 2026 Florida and Ohio
// specials filled class III seats, so both are up again here as regular elections.
const SENATE_CLASS_3 = [
  "AK",
  "AL",
  "AR",
  "AZ",
  "CA",
  "CO",
  "CT",
  "FL",
  "GA",
  "HI",
  "IA",
  "ID",
  "IL",
  "IN",
  "KS",
  "KY",
  "LA",
  "MD",
  "MO",
  "NC",
  "ND",
  "NH",
  "NV",
  "NY",
  "OH",
  "OK",
  "OR",
  "PA",
  "SC",
  "SD",
  "UT",
  "VT",
  "WA",
  "WI",
] as const;

// Governors elected in 2024: four-year terms, plus New Hampshire and Vermont's two-year terms.
const GOVERNORS_2028 = ["DE", "IN", "MO", "MT", "NC", "ND", "NH", "UT", "VT", "WA", "WV"] as const;

// Every House seat in the 2020 apportionment, numbered 1..n; single-seat states are at-large (0).
const houseContests2028 = (): Contest[] =>
  Object.entries(HOUSE_SEATS_2020)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .flatMap(([state, seats]) =>
      Array.from({ length: seats }, (_, index) => ({
        office: "house" as const,
        state,
        district: seats === 1 ? 0 : index + 1,
        special: false,
        status: "scheduled" as const,
        basis: "census-apportionment-2020" as const,
        dates: ELECTION_DAY_2028_DATES,
      })),
    );

const ELECTION_2027: UpcomingElection = {
  year: 2027,
  name: "2027 elections",
  date: "2027-11-02",
  dateSource: "ky-board-of-elections-2027",
  contests: [
    {
      office: "governor",
      state: "KY",
      special: false,
      status: "scheduled",
      basis: "ky-board-of-elections-2027",
      dates: [
        { kind: "primary", date: "2027-05-18", source: "ky-board-of-elections-2027" },
        general("2027-11-02", "ky-board-of-elections-2027"),
      ],
    },
    {
      office: "governor",
      state: "LA",
      special: false,
      status: "scheduled",
      basis: "la-ethics-2027",
      dates: [
        { kind: "primary", date: "2027-10-09", source: "la-ethics-2027" },
        { kind: "general-if-no-majority", date: "2027-11-20", source: "la-ethics-2027" },
      ],
    },
    {
      office: "governor",
      state: "MS",
      special: false,
      status: "scheduled",
      basis: "ms-sos-2026-2027",
      dates: [
        { kind: "primary", date: "2027-08-03", source: "ms-sos-2026-2027" },
        { kind: "primary-runoff", date: "2027-08-31", source: "ms-sos-2026-2027" },
        general("2027-11-02", "ms-sos-2026-2027"),
        { kind: "general-runoff", date: "2027-11-30", source: "ms-sos-2026-2027" },
      ],
    },
    {
      office: "senate",
      state: "MN",
      special: true,
      senateClass: 1,
      status: "expected",
      basis: "mpr-mn-senate-2027",
      dates: [
        { kind: "primary", date: "2027-08-10", source: "mpr-mn-senate-2027" },
        general("2027-11-02", "mpr-mn-senate-2027"),
      ],
    },
  ],
};

const ELECTION_2028: UpcomingElection = {
  year: 2028,
  name: "2028 elections",
  date: ELECTION_DAY_2028,
  dateSource: "us-code-election-day",
  contests: [
    {
      office: "president",
      state: "US",
      special: false,
      status: "scheduled",
      basis: "us-code-election-day",
      dates: ELECTION_DAY_2028_DATES,
    },
    ...SENATE_CLASS_3.map((state): Contest => ({
      office: "senate",
      state,
      special: false,
      senateClass: 3,
      status: "scheduled",
      basis: "senate-class-3",
      dates: ELECTION_DAY_2028_DATES,
    })),
    {
      office: "senate",
      state: "TN",
      special: true,
      senateClass: 1,
      status: "expected",
      basis: "rollcall-tn-senate-2028",
      dates: ELECTION_DAY_2028_DATES,
    },
    ...GOVERNORS_2028.map((state): Contest => ({
      office: "governor",
      state,
      special: false,
      status: "scheduled",
      basis: "cks-governor-2024",
      dates: ELECTION_DAY_2028_DATES,
    })),
    ...houseContests2028(),
  ],
};

export const UPCOMING_ELECTIONS: Readonly<Record<UpcomingYear, UpcomingElection>> = {
  2027: ELECTION_2027,
  2028: ELECTION_2028,
};
