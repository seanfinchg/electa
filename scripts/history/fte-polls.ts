// FiveThirtyEight's raw polls file (pollster-ratings/raw_polls.csv): one row per poll question in
// the weeks before an election, with the top two finishers' poll shares and their actual vote
// shares. Electa keeps general elections for president, Senate, governor and House (specials and
// runoffs included); primaries and the national House generic ballot are left out.
//
// What the file doesn't have, and Electa doesn't fill in (DECISIONS): fieldwork start and end
// (only the median day), who was asked (LV/RV/A), every answer (only the top two finishers), and
// which sample sizes are real (538 estimates missing ones), so sample size isn't kept.
import {
  PastPollsFileSchema,
  type PastPoll,
  type PastPollOffice,
  type PastPollRace,
  type PastPollsFile,
  type PastRaceKind,
} from "../../src/lib/past-polls/schema.ts";
import type { Row } from "./delimited.ts";

const OFFICES: Readonly<Record<string, PastPollOffice>> = {
  Pres: "president",
  Sen: "senate",
  Gov: "governor",
  House: "house",
};

const KINDS: Readonly<Record<string, PastRaceKind>> = {
  G: "general",
  GS: "special",
  R: "runoff",
  SR: "special-runoff",
};

// "2016_Pres-G_PA" → office, kind and location; anything else (primaries, "House-G-US") undefined.
const RACE = /^(\d{4})_(Pres|Sen|Gov|House)-(G|GS|R|SR)_([A-Z]{2}(?:-\d{1,2})?|[MN]\d)$/;

const absent = (value: string | undefined): boolean =>
  value === undefined || value === "" || value === "NA";

const share = (value: string | undefined): number | undefined => {
  if (absent(value)) return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= 100 ? number : undefined;
};

export const raceSlug = (race: string): string => race.toLowerCase().replaceAll("_", "-");

type Parsed = { race: Omit<PastPollRace, "polls">; poll: PastPoll };

const parseRow = (row: Row): Parsed | undefined => {
  const match = RACE.exec(row["race"] ?? "");
  const office = OFFICES[match?.[2] ?? ""];
  const kind = KINDS[match?.[3] ?? ""];
  const location = match?.[4];
  const cycle = Number(row["cycle"]);
  const actual1 = share(row["cand1_actual"]);
  const actual2 = share(row["cand2_actual"]);
  const pct1 = share(row["cand1_pct"]);
  const pct2 = share(row["cand2_pct"]);
  if (
    match === null ||
    office === undefined ||
    kind === undefined ||
    location === undefined ||
    // House rows without a district are the national generic ballot.
    (office === "house") !== location.includes("-") ||
    !Number.isInteger(cycle) ||
    actual1 === undefined ||
    actual2 === undefined ||
    pct1 === undefined ||
    pct2 === undefined ||
    absent(row["question_id"]) ||
    absent(row["poll_id"]) ||
    absent(row["pollster"]) ||
    absent(row["cand1_name"]) ||
    absent(row["cand2_name"])
  )
    return undefined;
  const race = row["race"] ?? "";
  return {
    race: {
      race,
      slug: raceSlug(race),
      cycle,
      electionDate: row["electiondate"] ?? "",
      office,
      kind,
      location,
      candidates: [
        { name: row["cand1_name"] ?? "", party: row["cand1_party"] ?? "", actual: actual1 },
        { name: row["cand2_name"] ?? "", party: row["cand2_party"] ?? "", actual: actual2 },
      ],
    },
    poll: {
      id: row["question_id"] ?? "",
      pollId: row["poll_id"] ?? "",
      pollster: row["pollster"] ?? "",
      date: row["polldate"] ?? "",
      ...(absent(row["methodology"]) ? {} : { methodology: row["methodology"] }),
      ...(absent(row["partisan"]) ? {} : { partisan: row["partisan"] }),
      shares: [pct1, pct2],
    },
  };
};

const newestFirst = (a: PastPoll, b: PastPoll) =>
  b.date.localeCompare(a.date) || a.id.localeCompare(b.id, "en", { numeric: true });

// Newest cycle first; within a cycle president, Senate, governor, House, then by race key.
const OFFICE_ORDER: readonly PastPollOffice[] = ["president", "senate", "governor", "house"];
const raceOrder = (a: PastPollRace, b: PastPollRace) =>
  b.cycle - a.cycle ||
  OFFICE_ORDER.indexOf(a.office) - OFFICE_ORDER.indexOf(b.office) ||
  a.race.localeCompare(b.race, "en", { numeric: true });

export const fteGeneralPolls = (
  rows: readonly Row[],
  source: PastPollsFile["source"],
): PastPollsFile => {
  const races = new Map<string, PastPollRace>();
  for (const row of rows) {
    const parsed = parseRow(row);
    if (parsed === undefined) continue;
    const kept = races.get(parsed.race.race);
    if (kept === undefined) races.set(parsed.race.race, { ...parsed.race, polls: [parsed.poll] });
    else kept.polls.push(parsed.poll);
  }
  const sorted = [...races.values()]
    .map((race) => ({ ...race, polls: race.polls.toSorted(newestFirst) }))
    .toSorted(raceOrder);
  // Parse what we're about to write, so the app can never receive a file its schema rejects.
  return PastPollsFileSchema.parse({ source, races: sorted });
};
