import { historyHref } from "@/lib/history/seat.ts";
import type { Party, Race } from "@/lib/races/types.ts";

// Everything the map's tooltip, side panel and race list need about one race, as plain data
// that can cross from server to client components.

export type DetailCandidate = {
  name: string;
  party: Party;
  partyLabel: string;
  incumbent: boolean;
  votes?: number;
  percent?: number;
  winner: boolean;
};

type RaceStatusKind = Race["status"]["kind"];

export type RaceDetail = {
  id: string;
  // The map shape the race is drawn on: "PA" for statewide races, "PA-07" for House seats.
  shapeId: string;
  state: string;
  title: string;
  // The seat's past results (/races/history/<seat>).
  historyHref: string;
  statusKind: RaceStatusKind;
  statusText: string;
  caller?: string;
  winnerParty?: Party;
  percentReporting?: number;
  candidates: readonly DetailCandidate[];
};

// Every race has its own page; maps, lists and the live dashboard link to it.
export const raceHref = (id: string): string => `/races/${encodeURIComponent(id)}`;

export const shapeIdFor = (race: Race): string => {
  if (race.key.office !== "house") return race.key.state;
  const seat =
    race.key.district === undefined || race.key.district === 0
      ? "AL"
      : String(race.key.district).padStart(2, "0");
  return `${race.key.state}-${seat}`;
};

const statusText = (race: Race): string => {
  const { status } = race;
  if (status.kind === "called") return `Called by ${status.call.caller}`;
  if (status.kind === "runoff") return `Runoff, per ${status.caller}`;
  return "Not yet called";
};

const callerOf = (status: Race["status"]): string | undefined => {
  if (status.kind === "called") return status.call.caller;
  if (status.kind === "runoff") return status.caller;
  return undefined;
};

export const toDetail = (race: Race): RaceDetail => {
  const { status } = race;
  const winnerName = status.kind === "called" ? status.call.winner.name : undefined;
  const caller = callerOf(status);
  return {
    id: race.id,
    shapeId: shapeIdFor(race),
    state: race.key.state,
    title: race.key.special ? `${race.name} (special)` : race.name,
    historyHref: historyHref(race.key),
    statusKind: status.kind,
    statusText: statusText(race),
    ...(caller === undefined ? {} : { caller }),
    ...(status.kind === "called" ? { winnerParty: status.call.winner.party } : {}),
    ...(race.percentReporting === undefined ? {} : { percentReporting: race.percentReporting }),
    candidates: race.candidates.map((candidate) => ({
      name: candidate.name,
      party: candidate.party,
      partyLabel: candidate.partyLabel,
      incumbent: candidate.incumbent,
      ...(candidate.votes === undefined ? {} : { votes: candidate.votes }),
      ...(candidate.percent === undefined ? {} : { percent: candidate.percent }),
      winner: candidate.name === winnerName,
    })),
  };
};

// How close an uncalled race is: the gap between the top two, in points. Undefined until votes
// are counted. Used to list the closest races first.
export const marginPoints = (detail: RaceDetail): number | undefined => {
  const [first, second] = detail.candidates;
  if (first?.percent === undefined || (first.votes ?? 0) === 0) return undefined;
  return first.percent - (second?.percent ?? 0);
};
