import { hasAtLargeSeat, stateByPostal } from "@/lib/geo/states.ts";
import {
  PastPollsFileSchema,
  type PastPoll,
  type PastPollOffice,
  type PastPollRace,
  type PastRaceKind,
} from "@/lib/past-polls/schema.ts";
import type { AverageInput } from "@/lib/polls/types.ts";

// Past polls (E-44) in Electa's vocabulary: titles, links to each race's result, and the shape
// Electa's own average reads. FiveThirtyEight gives only each poll's median field date, so that
// day stands in as both the start and end of fieldwork for the average and the chart, and the
// page says so.

export type PastPolls =
  | { ok: true; commit: string; committed: string; races: readonly PastPollRace[] }
  | { ok: false; reason: "missing" | "schema" };

export const parsePastPolls = (text: string): PastPolls => {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "schema" };
  }
  const parsed = PastPollsFileSchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: "schema" };
  return { ok: true, ...parsed.data.source, races: parsed.data.races };
};

export const OFFICE_LABEL: Readonly<Record<PastPollOffice, string>> = {
  president: "President",
  senate: "Senate",
  governor: "Governor",
  house: "House",
};

const KIND_LABEL: Readonly<Record<PastRaceKind, string>> = {
  general: "",
  special: " (special)",
  runoff: " (runoff)",
  "special-runoff": " (special runoff)",
};

const ORDINAL_SUFFIX: Readonly<Record<string, string>> = { one: "st", two: "nd", few: "rd" };
const ordinalRules = new Intl.PluralRules("en-US", { type: "ordinal" });
const ordinal = (n: number) => `${n}${ORDINAL_SUFFIX[ordinalRules.select(n)] ?? "th"}`;

const DISTRICT_STATE: Readonly<Record<string, string>> = { M: "ME", N: "NE" };

// "PA" → "Pennsylvania"; "PA-7" → "Pennsylvania's 7th district"; "M2" → "Maine's 2nd district";
// "US" → "National popular vote".
export const locationTitle = (location: string): string => {
  if (location === "US") return "National popular vote";
  const elector = /^([MN])(\d)$/.exec(location);
  if (elector !== null) {
    const state = stateByPostal(DISTRICT_STATE[elector[1] ?? ""] ?? "");
    return `${state?.name ?? location}'s ${ordinal(Number(elector[2]))} district`;
  }
  const [postal = "", district] = location.split("-");
  const name = stateByPostal(postal)?.name ?? postal;
  if (district === undefined) return name;
  return hasAtLargeSeat(postal)
    ? `${name} at-large`
    : `${name}'s ${ordinal(Number(district))} district`;
};

export const raceTitle = (race: PastPollRace): string =>
  `${race.cycle} ${OFFICE_LABEL[race.office]}: ${locationTitle(race.location)}${KIND_LABEL[race.kind]}`;

export const pastPollsHref = (cycle?: number): string =>
  cycle === undefined ? "/polls/past" : `/polls/past/${cycle}`;

export const pastRaceHref = (race: PastPollRace): string =>
  `/polls/past/${race.cycle}/${race.slug}`;

// Montana had a single seat after the 1990, 2000 and 2010 apportionments (elections 1992–2020)
// and two from 2022 (Census Bureau). The other at-large states had one seat throughout 538's
// cycles (1998–2022).
const atLargeIn = (postal: string, cycle: number): boolean =>
  hasAtLargeSeat(postal) || (postal === "MT" && cycle >= 1992 && cycle <= 2020);

// The result page Electa already has for the race, or undefined where it has none: presidential
// results by state (E-22) and each seat's history (E-15).
export const resultHref = (race: PastPollRace): string | undefined => {
  const [postal = "", district] = race.location.split("-");
  if (race.office === "president") {
    if (race.location === "US") return `/president/${race.cycle}`;
    return stateByPostal(postal) === undefined
      ? undefined
      : `/president/state/${postal.toLowerCase()}`;
  }
  if (stateByPostal(postal) === undefined) return undefined;
  if (race.office !== "house") return `/races/history/${race.office}-${postal}`;
  if (district === undefined) return undefined;
  const seat = atLargeIn(postal, race.cycle) ? "AL" : district.padStart(2, "0");
  return `/races/history/house-${postal}-${seat}`;
};

// The way back from a result page to its polls: the races whose result page is `href`.
export const racesWithResultAt = (
  races: readonly PastPollRace[],
  href: string,
): readonly PastPollRace[] => races.filter((race) => resultHref(race) === href);

const isSpecialKind = (kind: PastRaceKind) => kind === "special" || kind === "special-runoff";
const isRunoffKind = (kind: PastRaceKind) => kind === "runoff" || kind === "special-runoff";

// The past-polls races for one stored election on a result page: the same year (538's cycle, or
// the year of its election day, for runoffs and specials held after the cycle), and the same
// kind of contest (special or regular, runoff or not), so a link never crosses to a different
// race for the same seat.
export const racesForElection = (
  races: readonly PastPollRace[],
  election: { year: number; special: boolean; runoff: boolean },
): readonly PastPollRace[] =>
  races.filter(
    (race) =>
      (race.cycle === election.year || Number(race.electionDate.slice(0, 4)) === election.year) &&
      isSpecialKind(race.kind) === election.special &&
      isRunoffKind(race.kind) === election.runoff,
  );

// A poll in the shape Electa's average and chart read. 538 gives no population and its partisan
// flag is broader than "a campaign's own poll", so no poll is marked internal or by population.
export const averageInput = (race: PastPollRace, poll: PastPoll): AverageInput => ({
  id: poll.id,
  pollster: poll.pollster,
  startDate: poll.date,
  endDate: poll.date,
  internal: false,
  answers: race.candidates.map((candidate, index) => ({
    choice: candidate.name,
    percent: poll.shares[index] ?? 0,
  })),
});

export const candidateNames = (race: PastPollRace): readonly string[] =>
  race.candidates.map((candidate) => candidate.name);

// Distinct cycles, newest first, with how many races each has.
export const cycles = (
  races: readonly PastPollRace[],
): readonly { cycle: number; races: number; polls: number }[] => {
  const byCycle = new Map<number, { races: number; polls: number }>();
  for (const race of races) {
    const entry = byCycle.get(race.cycle) ?? { races: 0, polls: 0 };
    byCycle.set(race.cycle, { races: entry.races + 1, polls: entry.polls + race.polls.length });
  }
  return [...byCycle.entries()]
    .toSorted(([a], [b]) => b - a)
    .map(([cycle, counts]) => ({ cycle, ...counts }));
};

// One cycle's races, by office in the stored order (president, Senate, governor, House).
export const racesByOffice = (
  races: readonly PastPollRace[],
  cycle: number,
): readonly { office: PastPollOffice; races: readonly PastPollRace[] }[] => {
  const inCycle = races.filter((race) => race.cycle === cycle);
  return (["president", "senate", "governor", "house"] as const).flatMap((office) => {
    const list = inCycle.filter((race) => race.office === office);
    return list.length > 0 ? [{ office, races: list }] : [];
  });
};

// "48.5%": the actual share to one decimal, as 538 computed it.
export const formatActual = (share: number): string => `${share.toFixed(1)}%`;
