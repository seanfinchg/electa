import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseDelimited } from "./delimited.ts";
import { fteGeneralPolls, raceSlug } from "./fte-polls.ts";

const rows = parseDelimited(readFileSync("fixtures/fivethirtyeight/raw_polls.csv", "utf8"), ",");
const file = fteGeneralPolls(rows, { commit: "be387bc", committed: "2024-01-25" });
const race = (key: string) => file.races.find((entry) => entry.race === key);

describe("fteGeneralPolls", () => {
  it("keeps general elections and leaves out primaries and the generic ballot", () => {
    expect(file.races.map((entry) => entry.race)).toEqual([
      "2020_Pres-G_M2",
      "2020_Sen-SR_GA",
      "2018_House-G_WY-1",
      "2016_Pres-G_PA",
      "2016_House-R_LA-4",
    ]);
  });

  it("reads specials and runoffs from the race key, with the election's own date", () => {
    expect(race("2020_Sen-SR_GA")).toMatchObject({
      cycle: 2020,
      office: "senate",
      kind: "special-runoff",
      electionDate: "2021-01-05",
      location: "GA",
    });
    expect(race("2016_House-R_LA-4")).toMatchObject({ office: "house", kind: "runoff" });
  });

  it("unquotes names with quotes inside them", () => {
    expect(race("2016_House-R_LA-4")?.candidates[1].name).toBe('"Mike" Johnson');
  });

  it("keeps the top two finishers with their actual shares and each poll's shares", () => {
    const pa = race("2016_Pres-G_PA");
    expect(pa?.candidates.map((candidate) => candidate.party)).toEqual(["DEM", "REP"]);
    expect(pa?.polls[0]?.shares).toHaveLength(2);
    expect(pa?.candidates[0].actual).toBeGreaterThan(40);
  });

  it("lists polls newest first by median field date", () => {
    const dates = race("2016_Pres-G_PA")?.polls.map((poll) => poll.date) ?? [];
    expect(dates).toEqual(dates.toSorted().toReversed());
  });

  it("keeps the partisan flag and drops 538's NA placeholders", () => {
    const la = race("2016_House-R_LA-4")?.polls[0];
    expect(la?.partisan).toBe("REP");
    expect(race("2018_House-G_WY-1")?.polls[0]).not.toHaveProperty("partisan");
  });
});

describe("raceSlug", () => {
  it("turns the race key into a lower-case path segment", () => {
    expect(raceSlug("2020_Sen-SR_GA")).toBe("2020-sen-sr-ga");
  });
});
