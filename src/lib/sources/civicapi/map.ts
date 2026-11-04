import type { ElectionId } from "@/lib/elections.ts";
import { stateByPostal } from "@/lib/geo/states.ts";
import {
  raceId,
  type Candidate,
  type Office,
  type Party,
  type Race,
  type RaceKey,
  type RaceStatus,
  type SeatCount,
} from "@/lib/races/types.ts";
import type { CivicCandidate, CivicRace, CivicRegion } from "@/lib/sources/civicapi/schema.ts";

// Maps a civicAPI national "aggregate" race (one region per state or district) into Electa races.
// civicAPI calls races with its own decision desk and flags the winner on the candidate; it gives
// no per-race call time, so `calledAt` is left out and the page shows the data's "as of" time.

export const CIVIC_CALLER = "civicAPI decision desk";

// civicAPI keys Senate specials by state like regular seats. 2026 specials: Florida and Ohio
// (source: Wikipedia, "2026 United States Senate elections").
const SENATE_SPECIALS: Readonly<Partial<Record<ElectionId, readonly string[]>>> = {
  "2026-general": ["FL", "OH"],
};

const PARTIES: Readonly<Record<string, Party>> = {
  democratic: "democratic",
  "democratic-farmer-labor": "democratic",
  republican: "republican",
  independent: "independent",
};

const toParty = (label: string): Party => PARTIES[label.trim().toLowerCase()] ?? "other";

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

const toCandidate = (raw: CivicCandidate): Candidate => ({
  name: tidy(raw.name),
  party: toParty(raw.party),
  partyLabel: tidy(raw.party),
  incumbent: raw.incumbent,
  ...(raw.votes === undefined ? {} : { votes: raw.votes }),
  ...(raw.percent === undefined ? {} : { percent: raw.percent }),
});

// "pa" → Pennsylvania statewide; "pa-07" → district 7; "wy-al" → at-large (district 0).
export const parseRegionKey = (key: string): { state: string; district?: number } | undefined => {
  const match = /^([a-z]{2})(?:-(\d{1,2}|al))?$/.exec(key.toLowerCase());
  const postal = match?.[1]?.toUpperCase();
  if (postal === undefined || stateByPostal(postal) === undefined) return undefined;
  const district = match?.[2];
  if (district === undefined) return { state: postal };
  return { state: postal, district: district === "al" ? 0 : Number(district) };
};

const statusOf = (candidates: readonly CivicCandidate[]): RaceStatus => {
  const winners = candidates.filter((candidate) => candidate.winner);
  const [winner] = winners;
  if (winners.length === 1 && winner !== undefined) {
    return { kind: "called", call: { winner: toCandidate(winner), caller: CIVIC_CALLER } };
  }
  const advanced = candidates.filter((candidate) => candidate.advanced);
  if (advanced.length >= 2) {
    return { kind: "runoff", between: advanced.map(toCandidate), caller: CIVIC_CALLER };
  }
  // Zero or several winners flagged: not something we can present as a call.
  return { kind: "not-called" };
};

type MapOptions = { office: Office; election: ElectionId };

const toRace = (regionKey: string, region: CivicRegion, options: MapOptions): Race | undefined => {
  const place = parseRegionKey(regionKey);
  if (place === undefined) return undefined;
  const statewide = options.office !== "house";
  if (statewide === (place.district !== undefined)) return undefined;
  const key: RaceKey = {
    office: options.office,
    state: place.state,
    special:
      options.office === "senate" &&
      (SENATE_SPECIALS[options.election] ?? []).includes(place.state),
    ...(place.district === undefined ? {} : { district: place.district }),
  };
  const candidates = region.candidates
    .toSorted((a, b) => (b.votes ?? 0) - (a.votes ?? 0))
    .map(toCandidate);
  return {
    id: raceId(options.election, key),
    election: options.election,
    key,
    name: tidy(region.name),
    candidates,
    ...(region.percent_reporting === null || region.percent_reporting === undefined
      ? {}
      : { percentReporting: region.percent_reporting }),
    status: statusOf(region.candidates),
  };
};

export const mapAggregateRace = (raw: CivicRace, options: MapOptions): Race[] =>
  Object.entries(raw.region_results)
    .flatMap(([regionKey, region]) => {
      const race = toRace(regionKey, region, options);
      return race === undefined ? [] : [race];
    })
    .toSorted((a, b) => a.id.localeCompare(b.id));

// The national rows with seats ("Democrats": 50). Parties with no seats are left out.
export const mapSeats = (raw: CivicRace): SeatCount[] =>
  raw.candidates.flatMap((row) =>
    row.seats === undefined || row.seats === 0
      ? []
      : [{ party: toParty(row.party), label: tidy(row.name), seats: row.seats }],
  );
