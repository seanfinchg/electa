import { describe, expect, it } from "vitest";

import { orderedCandidates } from "@/lib/races/candidate-order.ts";
import type { Candidate } from "@/lib/races/types.ts";

const candidate = (name: string, votes?: number): Candidate => ({
  name,
  party: "other",
  partyLabel: "Other",
  incumbent: false,
  ...(votes === undefined ? {} : { votes }),
});

describe("orderedCandidates", () => {
  it("lists candidates by votes, most first, then alphabetically on a tie", () => {
    const ordered = orderedCandidates([
      candidate("C", 10),
      candidate("B"),
      candidate("A", 10),
      candidate("D", 30),
    ]);
    expect(ordered.map((entry) => entry.name)).toEqual(["D", "A", "C", "B"]);
  });
});
