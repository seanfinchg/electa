import { ELECTIONS, isSenateSpecial, type ElectionId } from "@/lib/elections.ts";
import { hasAtLargeSeat, stateByName, stateByPostal } from "@/lib/geo/states.ts";
import type { Poll, PollAnswer, PollPartisan } from "@/lib/polls/types.ts";
import { compareNames } from "@/lib/races/candidate-order.ts";
import { raceId, type Office, type RaceKey } from "@/lib/races/types.ts";
import type { VoteHubPoll } from "@/lib/sources/votehub/schema.ts";

// VoteHub's `poll_type` for each office Electa covers.
export const POLL_TYPE: Readonly<Record<Office, string>> = {
  senate: "us-senator",
  governor: "governor",
  house: "us-representative",
};

type MapOptions = { election: ElectionId; office: Office };

// Statewide subjects are "<year> <State>" for the general election and "<year> <State> <Party>"
// for a primary; House subjects are "<year> <ST>-<NN>". Anything else (primaries, other years)
// isn't a race Electa covers and is left out, never guessed at.
export const parseSubject = (
  subject: string,
  options: MapOptions,
): Omit<RaceKey, "special"> | undefined => {
  const year = ELECTIONS[options.election].date.slice(0, 4);
  const match = /^(\d{4}) (.+)$/.exec(subject.trim());
  if (match?.[1] !== year || match[2] === undefined) return undefined;
  const place = match[2];
  if (options.office !== "house") {
    const state = stateByName(place);
    return state === undefined ? undefined : { office: options.office, state: state.postal };
  }
  const seat = /^([A-Z]{2})-(\d{2})$/.exec(place);
  if (seat?.[1] === undefined || seat[2] === undefined) return undefined;
  const state = stateByPostal(seat[1]);
  if (state === undefined) return undefined;
  // VoteHub numbers at-large seats "AK-01"; Electa (like the results sources) uses 0.
  const district = hasAtLargeSeat(state.postal) ? 0 : Number(seat[2]);
  return { office: "house", state: state.postal, district };
};

const PARTISAN: Readonly<Record<string, PollPartisan["party"]>> = {
  DEM: "democratic",
  REP: "republican",
};

const toPartisan = (label: string | null): PollPartisan | undefined => {
  if (label === null || label.trim() === "") return undefined;
  return { party: PARTISAN[label.toUpperCase()] ?? "other", label };
};

// Only web links: a release link is shown as-is, so nothing else may become an href.
const toWebUrl = (url: string | null): string | undefined => {
  if (url === null) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
};

// Highest share first; equal shares by name, so no candidate is favoured by input order.
export const byShare = (a: PollAnswer, b: PollAnswer): number =>
  b.percent - a.percent || compareNames(a.choice, b.choice);

const toPoll = (row: VoteHubPoll, options: MapOptions): Poll | undefined => {
  const place = parseSubject(row.subject, options);
  if (place === undefined || row.answers.length === 0) return undefined;
  const key: RaceKey = {
    ...place,
    special: place.office === "senate" && isSenateSpecial(options.election, place.state),
  };
  const partisan = toPartisan(row.partisan);
  const sourceUrl = toWebUrl(row.url);
  return {
    id: row.id,
    election: options.election,
    raceId: raceId(options.election, key),
    race: key,
    pollster: row.pollster,
    sponsors: row.sponsors.filter((sponsor) => sponsor.trim() !== ""),
    startDate: row.start_date,
    endDate: row.end_date,
    ...(row.sample_size === null ? {} : { sampleSize: row.sample_size }),
    ...(row.population === null ? {} : { population: row.population }),
    ...(partisan === undefined ? {} : { partisan }),
    internal: row.internal === true,
    answers: row.answers
      .map((answer) => ({ choice: answer.choice, percent: answer.pct }))
      .toSorted(byShare),
    ...(sourceUrl === undefined ? {} : { sourceUrl }),
  };
};

// The general-election polls in one VoteHub poll type, mapped to Electa polls.
export const mapPolls = (rows: readonly VoteHubPoll[], options: MapOptions): Poll[] =>
  rows.flatMap((row) => {
    const poll = toPoll(row, options);
    return poll === undefined ? [] : [poll];
  });
