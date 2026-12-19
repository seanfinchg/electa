import { stateByPostal } from "@/lib/geo/states.ts";
import { historyHref } from "@/lib/history/seat.ts";
import {
  UPCOMING_ELECTIONS,
  type Contest,
  type ContestDateKind,
  type ContestOffice,
  type UpcomingElection,
  type UpcomingYear,
} from "@/lib/schedule/calendar.ts";
import {
  SCHEDULE_SOURCES,
  type ScheduleSource,
  type ScheduleSourceId,
} from "@/lib/schedule/sources.ts";

// What /elections/<year> shows: the contests on the ballot that year, grouped by office, with
// each date and the source it comes from.

export const ELECTION_YEARS = [2026, 2027, 2028] as const;
export type ElectionYear = (typeof ELECTION_YEARS)[number];

export const parseElectionYear = (value: string): ElectionYear | undefined =>
  ELECTION_YEARS.find((year) => String(year) === value);

export const isUpcomingYear = (year: ElectionYear): year is UpcomingYear => year !== 2026;

export const upcomingElection = (year: UpcomingYear): UpcomingElection => UPCOMING_ELECTIONS[year];

const OFFICE_ORDER: readonly ContestOffice[] = ["president", "senate", "governor", "house"];

export const CONTEST_OFFICE_TITLE: Readonly<Record<ContestOffice, string>> = {
  president: "President",
  senate: "Senate",
  governor: "Governor",
  house: "House",
};

export const NO_CANDIDATES_TEXT =
  "No candidates yet. Electa lists candidates once a state publishes its official candidate list; announced campaigns aren't listed.";

export const stateName = (postal: string): string => stateByPostal(postal)?.name ?? postal;

const ordinal = (n: number): string => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  const suffix = { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th";
  return `${n}${suffix}`;
};

const CLASS_NUMERAL = { 1: "I", 2: "II", 3: "III" } as const;

// "Kentucky governor", "Pennsylvania Senate (class III)", "Tennessee Senate (special, class I)",
// "Alaska's at-large district", "Ohio's 9th district", "President".
const senateTitle = (contest: Contest, state: string): string => {
  const parts = [
    contest.special ? "special" : undefined,
    contest.senateClass === undefined ? undefined : `class ${CLASS_NUMERAL[contest.senateClass]}`,
  ].filter((part) => part !== undefined);
  return parts.length === 0 ? `${state} Senate` : `${state} Senate (${parts.join(", ")})`;
};

const houseTitle = (contest: Contest, state: string): string =>
  contest.district === undefined || contest.district === 0
    ? `${state}'s at-large district`
    : `${state}'s ${ordinal(contest.district)} district`;

const TITLE: Readonly<Record<ContestOffice, (contest: Contest, state: string) => string>> = {
  president: () => "President",
  governor: (contest, state) => `${state} governor${contest.special ? " (special)" : ""}`,
  senate: senateTitle,
  house: houseTitle,
};

export const contestTitle = (contest: Contest): string =>
  TITLE[contest.office](contest, stateName(contest.state));

export const DATE_LABEL: Readonly<Record<ContestDateKind, string>> = {
  primary: "Primary",
  "primary-runoff": "Primary runoff, if needed",
  general: "General election",
  "general-if-no-majority": "General election, if no one wins a majority in the primary",
  "general-runoff": "General runoff, if needed",
};

const longDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

// Calendar dates are days, not instants: formatted in UTC so no visitor's zone moves them.
export const formatDay = (ymd: string): string => longDate.format(new Date(`${ymd}T00:00:00Z`));

export type OfficeGroup = { office: ContestOffice; contests: readonly Contest[] };

// Offices in a fixed order; within one, contests by state name, then district.
export const groupByOffice = (contests: readonly Contest[]): OfficeGroup[] =>
  OFFICE_ORDER.map((office) => ({
    office,
    contests: contests
      .filter((contest) => contest.office === office)
      .toSorted(
        (a, b) =>
          stateName(a.state).localeCompare(stateName(b.state)) ||
          (a.district ?? 0) - (b.district ?? 0) ||
          Number(a.special) - Number(b.special),
      ),
  })).filter((group) => group.contests.length > 0);

const signature = (contest: Contest): string =>
  JSON.stringify([contest.status, contest.basis, contest.dates]);

// When most of an office's contests share one source and the same dates (2028's class III
// seats), those are listed compactly under a single set of dates; the rest keep their own card.
export type SplitContests = { shared: readonly Contest[]; own: readonly Contest[] };

export const splitShared = (contests: readonly Contest[]): SplitContests => {
  const counts = new Map<string, number>();
  for (const contest of contests)
    counts.set(signature(contest), (counts.get(signature(contest)) ?? 0) + 1);
  const [common, count] = [...counts.entries()].toSorted((a, b) => b[1] - a[1])[0] ?? ["", 0];
  if (count < 4) return { shared: [], own: contests };
  return {
    shared: contests.filter((contest) => signature(contest) === common),
    own: contests.filter((contest) => signature(contest) !== common),
  };
};

// House seats in a compact list: one row per state, seats counted, states alphabetical by name.
export type StateSeats = { state: string; name: string; seats: number; atLarge: boolean };

export const houseByState = (contests: readonly Contest[]): StateSeats[] => {
  const counts = new Map<string, StateSeats>();
  for (const contest of contests) {
    if (contest.office !== "house") continue;
    const entry = counts.get(contest.state) ?? {
      state: contest.state,
      name: stateName(contest.state),
      seats: 0,
      atLarge: contest.district === 0,
    };
    counts.set(contest.state, { ...entry, seats: entry.seats + 1 });
  }
  return [...counts.values()].toSorted((a, b) => a.name.localeCompare(b.name));
};

// A seat's past results, where Electa has them. The presidency has no seat-history page.
export const pastResultsHref = (contest: Contest): string | undefined =>
  contest.office === "president"
    ? undefined
    : historyHref({
        office: contest.office,
        state: contest.state,
        special: false,
        ...(contest.district === undefined ? {} : { district: contest.district }),
      });

// Every source the year's page relies on, each once, in the order first used.
export const sourcesUsed = (election: UpcomingElection): ScheduleSource[] => {
  const ids = new Set<ScheduleSourceId>([election.dateSource]);
  for (const contest of election.contests) {
    ids.add(contest.basis);
    for (const date of contest.dates) ids.add(date.source);
  }
  return [...ids].map((id) => SCHEDULE_SOURCES[id]);
};

// "Expected" contests rest on a news report; the page says so beside them.
export const statusNote = (contest: Contest): string | undefined =>
  contest.status === "expected"
    ? `Expected, as reported by ${SCHEDULE_SOURCES[contest.basis].name.split(",")[0]}; the state hasn't published it yet.`
    : undefined;
