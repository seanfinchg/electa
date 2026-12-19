import { describe, expect, it } from "vitest";

import { STATES } from "@/lib/geo/states.ts";
import { electoralVotes2020, HOUSE_SEATS_2020 } from "@/lib/schedule/apportionment.ts";

describe("HOUSE_SEATS_2020", () => {
  it("apportions all 435 seats among the 50 states", () => {
    const states = STATES.filter((state) => state.postal !== "DC").map((state) => state.postal);
    expect(Object.keys(HOUSE_SEATS_2020).toSorted()).toEqual(states.toSorted());
    expect(Object.values(HOUSE_SEATS_2020).reduce((sum, seats) => sum + seats, 0)).toBe(435);
  });
});

describe("electoralVotes2020", () => {
  it("adds two senators to each state's House seats and gives DC three", () => {
    expect(electoralVotes2020("CA")).toBe(54);
    expect(electoralVotes2020("WY")).toBe(3);
    expect(electoralVotes2020("DC")).toBe(3);
  });

  it("totals 538, so 270 is a majority", () => {
    const total = STATES.reduce((sum, state) => sum + (electoralVotes2020(state.postal) ?? 0), 0);
    expect(total).toBe(538);
  });

  it("is undefined for anything that isn't a state or DC", () => {
    expect(electoralVotes2020("PR")).toBeUndefined();
  });
});
