import { describe, expect, it } from "vitest";

import { marginPoints, raceHref, shapeIdFor, toDetail } from "@/lib/races/race-detail.ts";
import type { Candidate, Race } from "@/lib/races/types.ts";

const dem: Candidate = {
  name: "A. Doe",
  party: "democratic",
  partyLabel: "Democratic",
  incumbent: false,
  votes: 520,
  percent: 52,
};
const rep: Candidate = {
  name: "B. Roe",
  party: "republican",
  partyLabel: "Republican",
  incumbent: true,
  votes: 480,
  percent: 48,
};

const house: Race = {
  id: "2026-general-house-PA-07",
  election: "2026-general",
  key: { office: "house", state: "PA", district: 7, special: false },
  name: "Pennsylvania's 7th Congressional District",
  candidates: [dem, rep],
  percentReporting: 81,
  status: { kind: "called", call: { winner: dem, caller: "Desk" } },
};

describe("raceHref", () => {
  it("links a race to its own page", () => {
    expect(raceHref("2026-general-house-PA-07")).toBe("/races/2026-general-house-PA-07");
  });
});

describe("shapeIdFor", () => {
  it("uses the state for statewide races and the district for House seats", () => {
    expect(shapeIdFor(house)).toBe("PA-07");
    expect(
      shapeIdFor({ ...house, key: { office: "house", state: "WY", district: 0, special: false } }),
    ).toBe("WY-AL");
    expect(shapeIdFor({ ...house, key: { office: "senate", state: "PA", special: false } })).toBe(
      "PA",
    );
  });
});

describe("toDetail", () => {
  it("flattens a called race and marks the winner", () => {
    const detail = toDetail(house);
    expect(detail).toMatchObject({
      shapeId: "PA-07",
      historyHref: "/races/history/house-PA-07",
      statusKind: "called",
      statusText: "Called by Desk",
      caller: "Desk",
      winnerParty: "democratic",
      percentReporting: 81,
    });
    expect(detail.candidates.map((c) => c.winner)).toEqual([true, false]);
  });

  it("leaves caller and winner out of an uncalled race", () => {
    const detail = toDetail({ ...house, status: { kind: "not-called" } });
    expect(detail.caller).toBeUndefined();
    expect(detail.winnerParty).toBeUndefined();
    expect(detail.statusText).toBe("Not yet called");
  });
});

describe("marginPoints", () => {
  it("is the gap between the top two once votes are counted", () => {
    expect(marginPoints(toDetail(house))).toBe(4);
    expect(
      marginPoints(toDetail({ ...house, candidates: [{ ...dem, votes: 0 }] })),
    ).toBeUndefined();
  });
});
