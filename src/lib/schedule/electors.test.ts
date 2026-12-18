import { describe, expect, it } from "vitest";

import {
  electorAllocation,
  ELECTORS_TO_WIN,
  methodText,
  TOTAL_ELECTORS,
} from "@/lib/schedule/electors.ts";

describe("electorAllocation", () => {
  const rows = electorAllocation();

  it("allots all 538 electors among the states and DC", () => {
    expect(rows).toHaveLength(51);
    expect(rows.reduce((sum, row) => sum + row.electors, 0)).toBe(TOTAL_ELECTORS);
    expect(ELECTORS_TO_WIN).toBe(270);
  });

  it("splits Maine and Nebraska by district and no one else", () => {
    const split = rows.filter((row) => row.method.kind === "district");
    expect(split.map((row) => [row.state, row.electors, row.method])).toEqual([
      ["ME", 4, { kind: "district", statewide: 2, districts: 2 }],
      ["NE", 5, { kind: "district", statewide: 2, districts: 3 }],
    ]);
  });

  it("sorts by state name", () => {
    expect(rows.slice(0, 2).map((row) => row.state)).toEqual(["AL", "AK"]);
  });
});

const allocationFor = (state: string) => {
  const row = electorAllocation().find((each) => each.state === state);
  if (row === undefined) throw new Error(`no allocation for ${state}`);
  return row;
};

describe("methodText", () => {
  it("describes each method in words", () => {
    expect(methodText(allocationFor("NE"))).toBe(
      "2 to the statewide winner, 1 to the winner of each of its 3 congressional districts",
    );
    expect(methodText(allocationFor("CA"))).toBe("All to the statewide winner");
  });
});
