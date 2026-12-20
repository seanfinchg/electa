import type { ElectionId } from "@/lib/elections.ts";
import type { Poll } from "@/lib/polls/types.ts";
import type { Office } from "@/lib/races/types.ts";
import { mapPolls } from "@/lib/sources/votehub/map.ts";
import { SnapshotFileSchema } from "@/lib/sources/votehub/snapshot.ts";

// The committed snapshot as a last good copy (D-48), dated by when it was fetched. Imported, not
// read from disk, so the build traces the files into the server bundle; loaded only on a fallback.
const FILES: Readonly<Record<Office, () => Promise<unknown>>> = {
  senate: async () => (await import("./saved/us-senator.json")).default,
  governor: async () => (await import("./saved/governor.json")).default,
  house: async () => (await import("./saved/us-representative.json")).default,
};

export const savedPolls =
  (election: ElectionId, office: Office) =>
  async (): Promise<{ data: readonly Poll[]; asOf: string }> => {
    const file = SnapshotFileSchema.parse(await FILES[office]());
    return { data: mapPolls(file.items, { election, office }), asOf: file.fetchedAt };
  };
