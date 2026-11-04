import { z } from "zod";

import { PartySchema, type Race } from "@/lib/races/types.ts";

// What Electa keeps of each refresh (E-20, DECISIONS D-21): a compact copy of one race's count and
// call, stamped with the source's own update time. Stored snapshots are read back from disk, so
// they are parsed like any other outside data.

const SnapshotCandidateSchema = z.object({
  name: z.string(),
  party: PartySchema,
  votes: z.number().nonnegative().optional(),
  percent: z.number().min(0).max(100).optional(),
});

export const RaceSnapshotSchema = z.object({
  // The source's update time for the data this snapshot came from.
  asOf: z.string(),
  percentExpected: z.number().min(0).max(100).optional(),
  candidates: z.array(SnapshotCandidateSchema),
  status: z.enum(["not-called", "called", "runoff"]),
  winner: z.string().optional(),
  caller: z.string().optional(),
});

export type RaceSnapshot = z.infer<typeof RaceSnapshotSchema>;

const callerOf = (status: Race["status"]): string | undefined => {
  if (status.kind === "called") return status.call.caller;
  if (status.kind === "runoff") return status.caller;
  return undefined;
};

export const toSnapshot = (race: Race, asOf: string): RaceSnapshot => {
  const { status } = race;
  const caller = callerOf(status);
  return {
    asOf,
    ...(race.percentReporting === undefined ? {} : { percentExpected: race.percentReporting }),
    candidates: race.candidates.map((candidate) => ({
      name: candidate.name,
      party: candidate.party,
      ...(candidate.votes === undefined ? {} : { votes: candidate.votes }),
      ...(candidate.percent === undefined ? {} : { percent: candidate.percent }),
    })),
    status: status.kind,
    ...(status.kind === "called" ? { winner: status.call.winner.name } : {}),
    ...(caller === undefined ? {} : { caller }),
  };
};

// Everything but the time, so a refresh that changed nothing for a race isn't stored again.
export const resultSignature = (snapshot: RaceSnapshot): string =>
  JSON.stringify({ ...snapshot, asOf: undefined });

// When Electa first saw each race call, per office. `atStart` marks calls already in the first
// data Electa recorded, whose real call time is earlier and unknown.
const CallSightingSchema = z.object({
  winner: z.string(),
  caller: z.string(),
  firstSeen: z.string(),
  atStart: z.boolean(),
});

export const CallIndexSchema = z.object({
  recordingSince: z.string(),
  // The source time of the newest data recorded.
  updatedAt: z.string(),
  calls: z.record(z.string(), CallSightingSchema),
});

export type CallSighting = z.infer<typeof CallSightingSchema>;
export type CallIndex = z.infer<typeof CallIndexSchema>;

// The index after one refresh: new calls get this data's time; a changed winner counts as a new
// call; a call the source withdrew is dropped. Data no newer than the index leaves it as it is.
export const updateCallIndex = (
  previous: CallIndex | undefined,
  races: readonly Race[],
  asOf: string,
): CallIndex => {
  if (previous !== undefined && Date.parse(asOf) <= Date.parse(previous.updatedAt)) return previous;
  const calls: Record<string, CallSighting> = {};
  for (const race of races) {
    if (race.status.kind !== "called") continue;
    const { winner, caller } = race.status.call;
    const seen = previous?.calls[race.id];
    calls[race.id] =
      seen !== undefined && seen.winner === winner.name
        ? seen
        : { winner: winner.name, caller, firstSeen: asOf, atStart: previous === undefined };
  }
  return { recordingSince: previous?.recordingSince ?? asOf, updatedAt: asOf, calls };
};
