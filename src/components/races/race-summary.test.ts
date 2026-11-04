import { describe, expect, it } from "vitest";

import { raceSummary } from "@/components/races/race-summary.ts";
import type { Candidate, Race } from "@/lib/races/types.ts";

const ossoff: Candidate = {
  name: "Jon Ossoff",
  party: "democratic",
  partyLabel: "Democratic",
  incumbent: true,
  votes: 2_000_000,
  percent: 51.24,
};
const collins: Candidate = {
  name: "Mike Collins",
  party: "republican",
  partyLabel: "Republican",
  incumbent: false,
  votes: 1_900_000,
  percent: 48.76,
};

const base: Race = {
  id: "2026-general-senate-GA",
  election: "2026-general",
  key: { office: "senate", state: "GA", special: false },
  name: "Georgia",
  candidates: [ossoff, collins],
  percentReporting: 88.87,
  status: { kind: "not-called" },
};

describe("raceSummary", () => {
  it("describes a called race with its caller and the winner's share", () => {
    expect(
      raceSummary({
        ...base,
        status: { kind: "called", call: { winner: ossoff, caller: "civicAPI decision desk" } },
      }),
    ).toEqual({
      race: "Georgia",
      status: "Called by civicAPI decision desk",
      leader: "Jon Ossoff (Democratic), 51.2%",
      reporting: "88.9%",
    });
  });

  it("says who leads an uncalled race without calling it", () => {
    expect(raceSummary(base)).toMatchObject({
      status: "Not yet called",
      leader: "Jon Ossoff (Democratic) leads, 51.2%",
    });
  });

  it("doesn't name a leader before any votes are counted", () => {
    const empty = { ...base, candidates: [{ ...ossoff, votes: 0 }], percentReporting: 0 };
    expect(raceSummary(empty)).toMatchObject({ leader: "No votes counted yet", reporting: "0%" });
  });

  it("marks specials and runoffs", () => {
    const special = { ...base, key: { ...base.key, special: true } };
    expect(raceSummary(special).race).toBe("Georgia (special)");
    expect(
      raceSummary({
        ...base,
        status: { kind: "runoff", between: [ossoff, collins], caller: "Desk" },
      }).leader,
    ).toBe("Jon Ossoff (Democratic) vs Mike Collins (Republican)");
  });

  it("says when reporting is unknown", () => {
    const { percentReporting: _ignored, ...unknown } = base;
    expect(raceSummary(unknown).reporting).toBe("Not reported");
  });
});
