import {
  UPCOMING_ELECTIONS,
  type Contest,
  type ContestDateKind,
  type UpcomingYear,
} from "@/lib/schedule/calendar.ts";
import type { ScheduleSourceId } from "@/lib/schedule/sources.ts";

// The primary calendar (E-37): the 2028 presidential nominating contests each national party
// has set, and the state primaries for the year's contests. A date a party or state hasn't set
// is shown as not set, never filled in from expectations (.claude/rules/neutrality.md).

export type NominatingParty = "democratic" | "republican";

type PresidentialContest = {
  // USPS abbreviation.
  state: string;
  kind: "primary" | "caucus";
  // Position in the party's early order.
  order: number;
  // Undefined when the party hasn't set one.
  date?: string;
};

export type PartyCalendar = {
  party: NominatingParty;
  contests: readonly PresidentialContest[];
  source: ScheduleSourceId;
  // What the party has and hasn't decided, in a sentence shown with the list.
  status: string;
};

// Listed in alphabetical order of party name, so neither always comes first by design.
export const PRESIDENTIAL_CALENDARS_2028: readonly PartyCalendar[] = [
  {
    party: "democratic",
    source: "dnc-2028-calendar",
    status:
      "The DNC set its six early contests and their dates on August 15, 2026. Other states follow on dates set by each state and party.",
    contests: [
      { state: "SC", kind: "primary", order: 1, date: "2028-01-22" },
      { state: "NV", kind: "primary", order: 2, date: "2028-02-01" },
      { state: "NH", kind: "primary", order: 3, date: "2028-02-08" },
      { state: "NM", kind: "primary", order: 4, date: "2028-02-15" },
      { state: "MI", kind: "primary", order: 5, date: "2028-02-22" },
      { state: "VA", kind: "primary", order: 6, date: "2028-02-29" },
    ],
  },
  {
    party: "republican",
    source: "kttc-rnc-2028",
    status:
      "The RNC voted on September 10, 2026 to keep Iowa's caucuses first, as reported by KTTC. It hasn't published dates or the rest of its order.",
    contests: [{ state: "IA", kind: "caucus", order: 1 }],
  },
];

// New Hampshire's law and the DNC's slot for it, reported side by side.
export const NEW_HAMPSHIRE_NOTE = {
  text: "New Hampshire law sets its presidential primary at least seven days before any similar contest in another state; the DNC calendar places it third.",
  source: "nh-rsa-653-9",
} as const satisfies { text: string; source: ScheduleSourceId };

export type StatePrimary = {
  date: string;
  kind: Extract<ContestDateKind, "primary" | "primary-runoff">;
  contest: Contest;
  source: ScheduleSourceId;
};

// Every primary date on the year's contests, earliest first, then by state.
export const statePrimaries = (year: UpcomingYear): StatePrimary[] =>
  UPCOMING_ELECTIONS[year].contests
    .flatMap((contest) =>
      contest.dates.flatMap((date) =>
        date.kind === "primary" || date.kind === "primary-runoff"
          ? [{ date: date.date, kind: date.kind, contest, source: date.source }]
          : [],
      ),
    )
    .toSorted(
      (a, b) => a.date.localeCompare(b.date) || a.contest.state.localeCompare(b.contest.state),
    );

// Calendar entries grouped by month ("2027-08"), months in order.
export const byMonth = <T extends { date: string }>(entries: readonly T[]): [string, T[]][] => {
  const months = new Map<string, T[]>();
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), entry]);
  }
  return [...months.entries()].toSorted(([a], [b]) => a.localeCompare(b));
};
