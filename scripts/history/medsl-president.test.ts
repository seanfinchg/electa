import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { PresidentFileSchema } from "../../src/lib/history/president-schema.ts";
import { parseDelimited } from "./delimited.ts";
import { firstNameFirst, medslPresident } from "./medsl-president.ts";

// Trimmed rows of the real MEDSL file (fixtures/medsl/README.md).
const rows = parseDelimited(
  readFileSync(new URL("../../fixtures/medsl/president-trimmed.csv", import.meta.url), "utf8"),
  ",",
);
const file = medslPresident(rows);

describe("medslPresident", () => {
  it("writes a file the app's schema accepts", () => {
    expect(PresidentFileSchema.safeParse(file).success).toBe(true);
  });

  it("lists each state's candidates by votes, names first-name-first", () => {
    const pa = file.years["2024"]?.["PA"];
    expect(pa?.candidates.slice(0, 2)).toEqual([
      { name: "DONALD J. TRUMP", party: "republican", label: "Republican", votes: 3543308 },
      { name: "KAMALA D. HARRIS", party: "democratic", label: "Democrat", votes: 3423042 },
    ]);
    expect(pa?.totalVotes).toBe(7034206);
  });

  it("keeps named candidates even when every row is flagged write-in (DC 2020)", () => {
    expect(file.years["2020"]?.["DC"]?.candidates[0]).toMatchObject({
      name: "JOSEPH R. BIDEN JR",
      votes: 317323,
    });
  });

  it("leaves over- and undervotes out of the total and counts write-ins as other", () => {
    const dc = file.years["2024"]?.["DC"];
    expect(dc?.totalVotes).toBe(325869);
    expect(dc?.candidates.map((candidate) => candidate.name)).toEqual([
      "KAMALA D. HARRIS",
      "DONALD J. TRUMP",
    ]);
    expect(dc?.otherVotes).toBe(2778 + 7830);
  });

  it("lists a third candidate above 1% (Utah 2016)", () => {
    expect(file.years["2016"]?.["UT"]?.candidates[2]?.name).toBe("EVAN MCMULLIN");
  });
});

describe("firstNameFirst", () => {
  it("moves the surname after the given names and keeps suffixes last", () => {
    expect(firstNameFirst("TRUMP, DONALD J.")).toBe("DONALD J. TRUMP");
    expect(firstNameFirst("BIDEN, JOSEPH R. JR")).toBe("JOSEPH R. BIDEN JR");
    expect(firstNameFirst('BUCHANAN, PATRICK ""PAT""')).toBe('PATRICK "PAT" BUCHANAN');
    expect(firstNameFirst("JILL STEIN")).toBe("JILL STEIN");
  });
});
