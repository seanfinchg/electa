import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  callDetail,
  electionYear,
  findRace,
  noComparisonText,
  parseRaceId,
  raceCardTitle,
  raceTitle,
} from "@/app/races/[id]/race-page.ts";
import type { Candidate, Office, Race } from "@/lib/races/types.ts";
import { mapAggregateRace } from "@/lib/sources/civicapi/map.ts";
import { CivicRaceSchema } from "@/lib/sources/civicapi/schema.ts";

// Trimmed real responses recorded on election night 2026 (see fixtures/civicapi/README.md).
const races = (name: string, office: Office): Race[] =>
  mapAggregateRace(
    CivicRaceSchema.parse(
      JSON.parse(
        readFileSync(new URL(`../../../../fixtures/civicapi/${name}`, import.meta.url), "utf8"),
      ),
    ),
    { election: "2026-general", office },
  );

const senate = races("race-87528-senate-trimmed.json", "senate");
const house = races("race-87524-house-trimmed.json", "house");

// A fixture race the tests rely on; fails loudly if the fixture changes.
const byId = (list: readonly Race[], id: string): Race => {
  const race = findRace(list, id);
  if (race === undefined) throw new Error(`Fixture has no race ${id}`);
  return race;
};

const candidate = (name: string, votes?: number): Candidate => ({
  name,
  party: "other",
  partyLabel: "Other",
  incumbent: false,
  ...(votes === undefined ? {} : { votes }),
});

describe("parseRaceId", () => {
  it("reads the election and office from a race id", () => {
    expect(parseRaceId("2026-general-house-PA-07")).toEqual({
      election: "2026-general",
      office: "house",
    });
    expect(parseRaceId("2026-general-senate-OH-special")).toEqual({
      election: "2026-general",
      office: "senate",
    });
  });

  it("rejects ids for elections or offices Electa doesn't cover", () => {
    expect(parseRaceId("2024-general-senate-PA")).toBeUndefined();
    expect(parseRaceId("2026-general-mayor-NY")).toBeUndefined();
    expect(parseRaceId("senate-PA")).toBeUndefined();
  });
});

describe("findRace", () => {
  it("finds a race in the source's results by its full id", () => {
    expect(findRace(house, "2026-general-house-PA-07")?.name).toBe(
      "Pennsylvania's 7th Congressional District",
    );
  });

  it("finds nothing for an id the source doesn't have", () => {
    expect(findRace(house, "2026-general-house-PA-99")).toBeUndefined();
  });
});

describe("raceTitle", () => {
  it("names statewide races by state and office, and marks specials", () => {
    expect(raceTitle(byId(senate, "2026-general-senate-GA"))).toBe("Georgia Senate");
    expect(raceTitle(byId(senate, "2026-general-senate-FL-special"))).toBe(
      "Florida Senate (special)",
    );
  });

  it("uses the source's full name for House seats", () => {
    expect(raceTitle(byId(house, "2026-general-house-WY-AL"))).toBe(
      "Wyoming's At-large Congressional District",
    );
  });
});

describe("callDetail", () => {
  it("names the projected winner of a called race", () => {
    const called = senate.find((race) => race.status.kind === "called");
    expect(called).toBeDefined();
    if (called?.status.kind !== "called") return;
    expect(callDetail(called)).toBe(
      `${called.status.call.winner.name} (${called.status.call.winner.partyLabel}) is the projected winner.`,
    );
  });

  it("says plainly when no call has been made", () => {
    const race: Race = {
      ...byId(house, "2026-general-house-PA-07"),
      status: { kind: "not-called" },
    };
    expect(callDetail(race)).toBe("No call has been made in this race yet.");
  });

  it("names the candidates advancing to a runoff", () => {
    const race: Race = {
      ...byId(house, "2026-general-house-PA-07"),
      status: {
        kind: "runoff",
        between: [candidate("A. Doe"), candidate("B. Roe")],
        caller: "civicAPI decision desk",
      },
    };
    expect(callDetail(race)).toBe(
      "No candidate won outright. Advancing to a runoff: A. Doe and B. Roe.",
    );
  });
});

describe("electionYear", () => {
  it("reads the year from an Election Day date", () => {
    expect(electionYear("2026-11-03")).toBe(2026);
  });
});

describe("noComparisonText", () => {
  it("explains why House races aren't compared", () => {
    expect(noComparisonText({ kind: "not-compared", reason: "house-lines" })).toContain(
      "redrew their House districts",
    );
  });

  it("explains specials and seats with no earlier election", () => {
    expect(noComparisonText({ kind: "not-compared", reason: "special" })).toContain(
      "outside its usual cycle",
    );
    expect(noComparisonText({ kind: "none" })).toContain("no earlier election");
  });
});

describe("raceCardTitle", () => {
  it("names a statewide race by state and office", () => {
    expect(raceCardTitle("2026-general-senate-GA")).toBe("Georgia Senate");
  });

  it("marks a special election", () => {
    expect(raceCardTitle("2026-general-senate-OH-special")).toBe("Ohio Senate (special)");
  });

  it("gives a House seat its district without the leading zero", () => {
    expect(raceCardTitle("2026-general-house-PA-07")).toBe("Pennsylvania House district 7");
  });

  it("names an at-large House seat", () => {
    expect(raceCardTitle("2026-general-house-AK-AL")).toBe("Alaska House at-large");
  });

  it("returns undefined for an id that isn't a race", () => {
    expect(raceCardTitle("not-a-race")).toBeUndefined();
    expect(raceCardTitle("2026-general-senate-ZZ")).toBeUndefined();
  });
});
