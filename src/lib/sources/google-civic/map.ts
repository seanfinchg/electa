import type { VoterInfoResponse } from "@/lib/sources/google-civic/schema.ts";

export type VotingPlaceKind = "polling" | "early" | "drop-off";

export type VotingPlace = {
  kind: VotingPlaceKind;
  name: string;
  address: string;
  hours: string | undefined;
};

export type VoterInfo = {
  electionName: string | undefined;
  electionDay: string | undefined;
  places: readonly VotingPlace[];
};

type RawPlace = NonNullable<VoterInfoResponse["pollingLocations"]>[number];

const addressLine = (place: RawPlace): string => {
  const a = place.address;
  if (a === undefined) return "";
  const street = [a.line1, a.line2, a.line3].filter((part) => part !== undefined && part !== "");
  const locality = [a.city, [a.state, a.zip].filter(Boolean).join(" ")].filter(Boolean);
  return [...street, ...locality].join(", ");
};

const toPlaces = (
  kind: VotingPlaceKind,
  raw: VoterInfoResponse["pollingLocations"],
): readonly VotingPlace[] =>
  (raw ?? []).map((place) => ({
    kind,
    name: place.address?.locationName ?? place.name ?? "Location name not given",
    address: addressLine(place),
    hours: place.pollingHours,
  }));

// Places keep the order the source returned them in; Electa doesn't rank them.
export const mapVoterInfo = (response: VoterInfoResponse): VoterInfo => ({
  electionName: response.election?.name,
  electionDay: response.election?.electionDay,
  places: [
    ...toPlaces("polling", response.pollingLocations),
    ...toPlaces("early", response.earlyVoteSites),
    ...toPlaces("drop-off", response.dropOffLocations),
  ],
});
