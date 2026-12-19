import { describe, expect, it } from "vitest";

import type { PastPollRace } from "@/lib/past-polls/schema.ts";
import {
  averageInput,
  cycles,
  locationTitle,
  parsePastPolls,
  raceTitle,
  racesByOffice,
  racesForElection,
  racesWithResultAt,
  resultHref,
} from "@/lib/past-polls/view.ts";

// Synthetic races in the stored shape.
const race = (overrides: Partial<PastPollRace>): PastPollRace => ({
  race: "2016_Pres-G_PA",
  slug: "2016-pres-g-pa",
  cycle: 2016,
  electionDate: "2016-11-08",
  office: "president",
  kind: "general",
  location: "PA",
  candidates: [
    { name: "Candidate A", party: "DEM", actual: 47.5 },
    { name: "Candidate B", party: "REP", actual: 48.2 },
  ],
  polls: [
    { id: "2", pollId: "20", pollster: "Pollster X", date: "2016-11-01", shares: [46, 44] },
    { id: "1", pollId: "10", pollster: "Pollster Y", date: "2016-10-25", shares: [45, 43] },
  ],
  ...overrides,
});

describe("locationTitle", () => {
  it("names states, districts, Maine and Nebraska districts and the nation", () => {
    expect(locationTitle("PA")).toBe("Pennsylvania");
    expect(locationTitle("PA-7")).toBe("Pennsylvania's 7th district");
    expect(locationTitle("WY-1")).toBe("Wyoming at-large");
    expect(locationTitle("M2")).toBe("Maine's 2nd district");
    expect(locationTitle("US")).toBe("National popular vote");
  });
});

describe("raceTitle", () => {
  it("adds the kind of race when it isn't a regular general", () => {
    expect(raceTitle(race({}))).toBe("2016 President: Pennsylvania");
    expect(raceTitle(race({ office: "senate", kind: "special-runoff", location: "GA" }))).toBe(
      "2016 Senate: Georgia (special runoff)",
    );
  });
});

describe("racesWithResultAt and racesForElection", () => {
  const races = [
    race({ office: "senate", location: "GA", cycle: 2020, electionDate: "2020-11-03" }),
    race({
      office: "senate",
      location: "GA",
      cycle: 2020,
      electionDate: "2021-01-05",
      kind: "special-runoff",
      slug: "2020-sen-sr-ga",
    }),
    race({
      office: "senate",
      location: "AL",
      cycle: 2018,
      electionDate: "2017-12-12",
      kind: "special",
    }),
  ];

  it("finds the races whose result page is the given one", () => {
    expect(racesWithResultAt(races, "/races/history/senate-GA")).toHaveLength(2);
    expect(racesWithResultAt(races, "/races/history/senate-PA")).toHaveLength(0);
  });

  it("matches the year and the kind of contest, never a different race for the seat", () => {
    const ga = racesWithResultAt(races, "/races/history/senate-GA");
    const regular = racesForElection(ga, { year: 2020, special: false, runoff: false });
    expect(regular.map((each) => each.kind)).toEqual(["general"]);
    const runoff = racesForElection(ga, { year: 2020, special: true, runoff: true });
    expect(runoff.map((each) => each.slug)).toEqual(["2020-sen-sr-ga"]);
    expect(racesForElection(ga, { year: 2018, special: false, runoff: false })).toEqual([]);
  });

  it("matches a special by its election day's year when 538 files it under the next cycle", () => {
    const al = racesWithResultAt(races, "/races/history/senate-AL");
    expect(racesForElection(al, { year: 2017, special: true, runoff: false })).toHaveLength(1);
  });
});

describe("resultHref", () => {
  it("links each race to the result page Electa has for it", () => {
    expect(resultHref(race({}))).toBe("/president/state/pa");
    expect(resultHref(race({ location: "US" }))).toBe("/president/2016");
    expect(resultHref(race({ office: "senate", location: "GA" }))).toBe("/races/history/senate-GA");
    expect(resultHref(race({ office: "house", location: "PA-7" }))).toBe(
      "/races/history/house-PA-07",
    );
    expect(resultHref(race({ office: "house", location: "WY-1" }))).toBe(
      "/races/history/house-WY-AL",
    );
  });

  it("numbers Montana's seat as the history files do in each cycle", () => {
    expect(resultHref(race({ office: "house", location: "MT-1", cycle: 2018 }))).toBe(
      "/races/history/house-MT-AL",
    );
    expect(resultHref(race({ office: "house", location: "MT-1", cycle: 2022 }))).toBe(
      "/races/history/house-MT-01",
    );
  });

  it("has no link where Electa has no result page", () => {
    expect(resultHref(race({ location: "M2" }))).toBeUndefined();
  });
});

describe("averageInput", () => {
  it("uses the median field day for both ends of fieldwork and marks nothing internal", () => {
    const subject = race({});
    const [poll] = subject.polls;
    if (poll === undefined) throw new Error("fixture has polls");
    expect(averageInput(subject, poll)).toEqual({
      id: "2",
      pollster: "Pollster X",
      startDate: "2016-11-01",
      endDate: "2016-11-01",
      internal: false,
      answers: [
        { choice: "Candidate A", percent: 46 },
        { choice: "Candidate B", percent: 44 },
      ],
    });
  });
});

describe("cycles", () => {
  it("counts races and polls per cycle, newest first", () => {
    const races = [race({}), race({ cycle: 2018, slug: "2018-pres-g-pa" })];
    expect(cycles(races)).toEqual([
      { cycle: 2018, races: 1, polls: 2 },
      { cycle: 2016, races: 1, polls: 2 },
    ]);
  });
});

describe("racesByOffice", () => {
  it("groups one cycle's races by office, president first", () => {
    const races = [race({ office: "senate" }), race({})];
    expect(racesByOffice(races, 2016).map((group) => group.office)).toEqual([
      "president",
      "senate",
    ]);
  });
});

describe("parsePastPolls", () => {
  it("reads a file that passes its schema", () => {
    const text = JSON.stringify({
      source: { commit: "be387bc", committed: "2024-01-25" },
      races: [race({})],
    });
    expect(parsePastPolls(text)).toMatchObject({ ok: true, commit: "be387bc" });
  });

  it("reports a schema failure instead of partial data", () => {
    expect(parsePastPolls('{"races":[]}')).toEqual({ ok: false, reason: "schema" });
    expect(parsePastPolls("not json")).toEqual({ ok: false, reason: "schema" });
  });
});
