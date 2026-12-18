import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseDelimited } from "./delimited.ts";
import { medslSenate } from "./medsl.ts";

// Trimmed rows of the real MEDSL file (fixtures/medsl/README.md).
const fixture = (name: string) =>
  parseDelimited(
    readFileSync(new URL(`../../fixtures/medsl/${name}`, import.meta.url), "utf8"),
    ",",
  );

const senate = medslSenate(fixture("senate-trimmed.csv"), 2006);
const find = (seat: string, year: number, special = false) =>
  senate.find(
    (entry) =>
      entry.seat === seat &&
      entry.election.year === year &&
      (entry.election.special === true) === special,
  )?.election;

describe("medslSenate", () => {
  it("names the most-voted candidate the winner and sums fusion lines", () => {
    const ny = find("NY", 1980);
    expect(ny?.outcome).toBe("won");
    expect(ny?.candidates[0]).toEqual({
      name: "ALFONSE M. D'AMATO",
      party: "republican",
      label: "Republican",
      votes: 2_699_652,
      won: true,
    });
    expect(ny?.totalVotes).toBe(6_014_914);
    // Blank write-ins and small parties are summed, not listed.
    expect(ny?.candidates.map((candidate) => candidate.name)).toEqual([
      "ALFONSE M. D'AMATO",
      "ELIZABETH HOLTZMAN",
      "JACOB K. JAVITS",
    ]);
    expect(ny?.otherVotes).toBe(21_465 + 3643 + 2715 + 4161 + 73);
  });

  it("keeps a runoff and drops the first round it replaced", () => {
    const georgia = senate.filter((entry) => entry.seat === "GA" && entry.election.year === 1992);
    expect(georgia).toHaveLength(1);
    expect(georgia[0]?.election.runoff).toBe(true);
    expect(georgia[0]?.election.candidates[0]?.name).toBe("PAUL COVERDELL");
  });

  it("marks MEDSL's one-vote placeholder as unopposed with no count", () => {
    const louisiana = find("LA", 1978);
    expect(louisiana?.outcome).toBe("unopposed");
    expect(louisiana?.totalVotes).toBeUndefined();
    expect(louisiana?.candidates[0]?.votes).toBeUndefined();
  });

  it("reads major parties from the detailed column when the simple one says other", () => {
    const special = find("GA", 2000, true);
    expect(special?.candidates[1]?.party).toBe("republican");
    expect(special?.candidates[1]?.label).toBe("Republican (Not Identified On Ballot)");
  });

  it("leaves years from the other dataset out", () => {
    expect(find("MT", 2006)).toBeUndefined();
  });
});
