import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { byShare, mapPolls, parseSubject } from "@/lib/sources/votehub/map.ts";
import { VoteHubPollsSchema, type VoteHubPoll } from "@/lib/sources/votehub/schema.ts";

// Trimmed real responses recorded on 2026-11-04 (see fixtures/votehub/README.md).
const fixture = (name: string) =>
  VoteHubPollsSchema.parse(
    JSON.parse(
      readFileSync(new URL(`../../../../fixtures/votehub/${name}`, import.meta.url), "utf8"),
    ),
  );

const general = "2026-general" as const;

const row = (overrides: Partial<VoteHubPoll>): VoteHubPoll => ({
  id: "poll-1",
  poll_type: "us-senator",
  subject: "2026 Michigan",
  seat_name: null,
  pollster: "Example Pollster",
  sponsors: [],
  start_date: "2026-10-01",
  end_date: "2026-10-03",
  sample_size: 800,
  population: "lv",
  url: "https://example.org/release",
  internal: false,
  partisan: null,
  answers: [
    { choice: "Candidate A", pct: 45 },
    { choice: "Candidate B", pct: 47 },
  ],
  ...overrides,
});

describe("parseSubject", () => {
  it("reads a statewide general-election race", () => {
    expect(parseSubject("2026 North Carolina", { election: general, office: "senate" })).toEqual({
      office: "senate",
      state: "NC",
    });
  });

  it("leaves out primaries and other years", () => {
    const senate = { election: general, office: "senate" } as const;
    expect(parseSubject("2026 Texas Democratic", senate)).toBeUndefined();
    expect(
      parseSubject("2025 Virginia", { election: general, office: "governor" }),
    ).toBeUndefined();
    expect(parseSubject("Generic", senate)).toBeUndefined();
  });

  it("reads House districts and turns at-large seats into district 0", () => {
    const house = { election: general, office: "house" } as const;
    expect(parseSubject("2026 PA-07", house)).toEqual({
      office: "house",
      state: "PA",
      district: 7,
    });
    expect(parseSubject("2026 AK-01", house)).toEqual({
      office: "house",
      state: "AK",
      district: 0,
    });
    expect(parseSubject("2026 Pennsylvania", house)).toBeUndefined();
  });
});

describe("byShare", () => {
  it("puts the highest share first and breaks ties by name", () => {
    const answers = [
      { choice: "Bea", percent: 40 },
      { choice: "Al", percent: 40 },
      { choice: "Cy", percent: 55 },
    ];
    expect(answers.toSorted(byShare).map((answer) => answer.choice)).toEqual(["Cy", "Al", "Bea"]);
  });
});

describe("mapPolls on the Senate fixture", () => {
  const polls = mapPolls(fixture("polls-us-senator-trimmed.json"), {
    election: general,
    office: "senate",
  });

  it("keeps general-election polls and drops primaries", () => {
    const races = new Set(polls.map((poll) => poll.raceId));
    expect(races).toEqual(
      new Set([
        "2026-general-senate-MI",
        "2026-general-senate-TX",
        "2026-general-senate-OH-special",
        "2026-general-senate-ME",
      ]),
    );
  });

  it("marks the Ohio seat as a special election", () => {
    const ohio = polls.find((poll) => poll.race.state === "OH");
    expect(ohio?.race.special).toBe(true);
  });

  it("keeps the pollster, sponsors, dates, sample and population as given", () => {
    const poll = polls.find((p) => p.id === "us-202upscf2886a6");
    expect(poll).toMatchObject({
      pollster: "Upswing Research",
      sponsors: ["Demand Justice"],
      startDate: "2026-10-24",
      endDate: "2026-10-28",
      sampleSize: 505,
      population: "lv",
      partisan: { party: "democratic", label: "DEM" },
      internal: false,
    });
    expect(poll?.answers).toEqual([
      { choice: "Abdul El-Sayed", percent: 50 },
      { choice: "Mike Rogers", percent: 45 },
    ]);
  });

  it("never invents a margin of error the source doesn't give", () => {
    expect(polls.every((poll) => poll.marginOfError === undefined)).toBe(true);
  });
});

describe("mapPolls on the governor and House fixtures", () => {
  it("drops last year's governor races", () => {
    const polls = mapPolls(fixture("polls-governor-trimmed.json"), {
      election: general,
      office: "governor",
    });
    expect(polls.length).toBeGreaterThan(0);
    expect(polls.every((poll) => poll.race.office === "governor")).toBe(true);
    expect(polls.some((poll) => poll.race.state === "VA")).toBe(false);
  });

  it("keys House polls by district", () => {
    const polls = mapPolls(fixture("polls-us-representative-trimmed.json"), {
      election: general,
      office: "house",
    });
    const ids = new Set(polls.map((poll) => poll.raceId));
    expect(ids).toEqual(
      new Set(["2026-general-house-AK-AL", "2026-general-house-PA-07", "2026-general-house-ME-02"]),
    );
  });
});

const mapOne = (overrides: Partial<VoteHubPoll>) =>
  mapPolls([row(overrides)], { election: general, office: "senate" });

describe("mapPolls on edge cases", () => {
  it("leaves out a missing sample size and population rather than guessing", () => {
    const [poll] = mapOne({ sample_size: null, population: null });
    expect(poll?.sampleSize).toBeUndefined();
    expect(poll?.population).toBeUndefined();
  });

  it("keeps only web links to the original release", () => {
    expect(mapOne({ url: "javascript:alert(1)" })[0]?.sourceUrl).toBeUndefined();
    expect(mapOne({ url: "not a url" })[0]?.sourceUrl).toBeUndefined();
    expect(mapOne({ url: null })[0]?.sourceUrl).toBeUndefined();
    expect(mapOne({})[0]?.sourceUrl).toBe("https://example.org/release");
  });

  it("keeps an unknown partisan label as the source wrote it", () => {
    expect(mapOne({ partisan: "LIB" })[0]?.partisan).toEqual({ party: "other", label: "LIB" });
  });

  it("drops polls with no answers", () => {
    expect(mapOne({ answers: [] })).toEqual([]);
  });
});

describe("VoteHubPollsSchema", () => {
  it("accepts the documented wrapped shape with string sample sizes", () => {
    const parsed = VoteHubPollsSchema.parse({
      polls: [{ ...row({}), sample_size: "1174" }],
    });
    expect(parsed[0]?.sample_size).toBe(1174);
  });

  it("reads a sample size of 0 as not given", () => {
    const parsed = VoteHubPollsSchema.parse([{ ...row({}), sample_size: 0 }]);
    expect(parsed[0]?.sample_size).toBeNull();
  });

  it("rejects a poll with a malformed date", () => {
    expect(VoteHubPollsSchema.safeParse([{ ...row({}), end_date: "Oct 3" }]).success).toBe(false);
  });
});
