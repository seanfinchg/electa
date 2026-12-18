import type { Party } from "@/lib/races/types.ts";
import { countedVotes, leadOf } from "@/lib/races/results-depth.ts";
import type { RaceSnapshot } from "@/lib/results-history/snapshot.ts";

// How one race's count moved, from the snapshots Electa stored (E-20). Only recorded points are
// used: nothing is interpolated between them, and the count before Electa started recording is
// unknown.

export type CountPoint = {
  asOf: string;
  counted?: number;
  percentExpected?: number;
  leader?: { name: string; party: Party };
  leadVotes?: number;
  leadPoints?: number;
  shares: ReadonlyArray<{ name: string; party: Party; percent?: number }>;
};

export const countSeries = (snapshots: readonly RaceSnapshot[]): CountPoint[] =>
  snapshots
    .toSorted((a, b) => Date.parse(a.asOf) - Date.parse(b.asOf))
    .map((snapshot) => {
      const counted = countedVotes(snapshot.candidates);
      const lead = leadOf(snapshot.candidates);
      return {
        asOf: snapshot.asOf,
        ...(counted === undefined ? {} : { counted }),
        ...(snapshot.percentExpected === undefined
          ? {}
          : { percentExpected: snapshot.percentExpected }),
        ...(lead === undefined
          ? {}
          : {
              leader: { name: lead.leader.name, party: lead.leader.party },
              ...(lead.votes === undefined ? {} : { leadVotes: lead.votes }),
              ...(lead.points === undefined ? {} : { leadPoints: lead.points }),
            }),
        shares: snapshot.candidates.map((candidate) => ({
          name: candidate.name,
          party: candidate.party,
          ...(candidate.percent === undefined ? {} : { percent: candidate.percent }),
        })),
      };
    });

export type LeaderChange = { asOf: string; from: string; to: string };

// Each time the candidate ahead changed between two recorded points. A tie leads no one, so
// passing through a tie isn't a change on its own.
export const leaderChanges = (points: readonly CountPoint[]): LeaderChange[] => {
  const changes: LeaderChange[] = [];
  let current: string | undefined;
  for (const point of points) {
    if (point.leader === undefined || point.leadVotes === 0) continue;
    if (current !== undefined && point.leader.name !== current) {
      changes.push({ asOf: point.asOf, from: current, to: point.leader.name });
    }
    current = point.leader.name;
  }
  return changes;
};
