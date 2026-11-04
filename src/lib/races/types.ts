import { z } from "zod";

import type { ElectionId } from "@/lib/elections.ts";

// Electa's own race vocabulary. Adapters map every source into these types; components never see
// a source's raw shape.

// Party as reported by the source, normalised. Anything else (Libertarian, Green, ...) is
// "other" with its name kept on the candidate.
export const PartySchema = z.enum(["democratic", "republican", "independent", "other"]);
export type Party = z.infer<typeof PartySchema>;

export const OfficeSchema = z.enum(["senate", "governor", "house"]);
export type Office = z.infer<typeof OfficeSchema>;

export type RaceKey = {
  office: Office;
  // USPS abbreviation.
  state: string;
  // House only; 0 for at-large seats.
  district?: number;
  special: boolean;
};

export type Candidate = {
  name: string;
  // Reported so far, when the source gives it.
  votes?: number;
  percent?: number;
  party: Party;
  // The party label as the source shows it ("Democratic-Farmer-Labor", "Libertarian").
  partyLabel: string;
  incumbent: boolean;
};

// Who called a race and when. A call always names its caller (.claude/rules/neutrality.md).
export type Call = {
  winner: Candidate;
  caller: string;
  // When the source says the race was called. Some sources only flag the winner.
  calledAt?: string;
};

export type RaceStatus =
  | { kind: "not-called" }
  | { kind: "called"; call: Call }
  // Georgia and Louisiana style: no one won outright; a later round decides.
  | { kind: "runoff"; between: readonly Candidate[]; caller: string };

export type Race = {
  id: string;
  election: ElectionId;
  key: RaceKey;
  // Display name from the source ("Pennsylvania's 7th Congressional District").
  name: string;
  candidates: readonly Candidate[];
  // 0–100, when the source reports it.
  percentReporting?: number;
  status: RaceStatus;
};

// Stable, readable ids: "2026-general-senate-PA", "2026-general-senate-OH-special",
// "2026-general-house-PA-07", "2026-general-house-WY-AL".
export const raceId = (election: ElectionId, key: RaceKey): string => {
  const district =
    key.office === "house"
      ? `-${key.district === undefined || key.district === 0 ? "AL" : String(key.district).padStart(2, "0")}`
      : "";
  return `${election}-${key.office}-${key.state}${district}${key.special ? "-special" : ""}`;
};

// Seats a party holds in the chamber after this election so far, including seats not up this
// cycle, as the source reports it.
export type SeatCount = { party: Party; label: string; seats: number };

export type OfficeResults = {
  races: readonly Race[];
  // Empty for offices without a chamber total (governors).
  seats: readonly SeatCount[];
};
