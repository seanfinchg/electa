import type { ElectionId } from "@/lib/elections.ts";
import type { Party, RaceKey } from "@/lib/races/types.ts";

// Electa's own poll vocabulary. Adapters map every polling source into these types; components
// never see a source's raw shape.

// Who was asked: likely voters, registered voters, all adults, or voters (unspecified).
export type PollPopulation = "lv" | "rv" | "a" | "v";

export type PollAnswer = {
  // As the source words it, usually a candidate's name. Sources that don't give a party leave it
  // out rather than guess.
  choice: string;
  percent: number;
};

// A poll sponsor the source marks as aligned with a party. Unknown labels keep their wording.
export type PollPartisan = { party: Party; label: string };

export type Poll = {
  id: string;
  election: ElectionId;
  // The race asked about, with the same id the results sources use.
  raceId: string;
  race: RaceKey;
  pollster: string;
  // Who paid for the poll, when anyone did.
  sponsors: readonly string[];
  // Fieldwork dates, YYYY-MM-DD.
  startDate: string;
  endDate: string;
  sampleSize?: number;
  population?: PollPopulation;
  // In percentage points, when the source gives it.
  marginOfError?: number;
  partisan?: PollPartisan;
  // A campaign's own poll, released by the campaign.
  internal: boolean;
  // Highest share first, ties by name.
  answers: readonly PollAnswer[];
  // The pollster's or sponsor's own release (http or https only).
  sourceUrl?: string;
};

// What Electa's average and trend chart read from a poll. Past polls from other datasets map into
// this shape without being tied to a current election or race key.
export type AverageInput = Pick<
  Poll,
  "id" | "pollster" | "startDate" | "endDate" | "population" | "internal" | "answers"
>;
