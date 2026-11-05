import { describe, expect, it } from "vitest";

import {
  callItems,
  callsSignature,
  feedEntries,
  recordSightings,
  type CallItem,
} from "@/app/live/call-feed.ts";
import type { Candidate, Race } from "@/lib/races/types.ts";

const winner = (name: string): Candidate => ({
  name,
  party: "democratic",
  partyLabel: "Democratic",
  incumbent: false,
});

const race = (office: Race["key"]["office"], state: string, called: string | undefined): Race => ({
  id: `2026-general-${office}-${state}`,
  election: "2026-general",
  key: { office, state, special: state === "OH", ...(office === "house" ? { district: 1 } : {}) },
  name: state,
  candidates: [],
  status:
    called === undefined
      ? { kind: "not-called" }
      : { kind: "called", call: { winner: winner(called), caller: "civicAPI decision desk" } },
});

const call = (id: string, asOf: string): CallItem => ({
  id,
  href: `/races/${id}`,
  office: "Senate",
  title: id,
  winner: "A. Doe",
  party: "democratic",
  partyLabel: "Democratic",
  caller: "civicAPI decision desk",
  asOf,
});

describe("callItems", () => {
  it("lists called races only: Senate, then governors, then House, each by name", () => {
    const items = callItems([
      { office: "house", asOf: "t3", results: { races: [race("house", "AK", "H")], seats: [] } },
      {
        office: "senate",
        asOf: "t1",
        results: {
          races: [
            race("senate", "TX", "T"),
            race("senate", "OH", "O"),
            race("senate", "ME", undefined),
          ],
          seats: [],
        },
      },
      {
        office: "governor",
        asOf: "t2",
        results: { races: [race("governor", "AZ", "Z")], seats: [] },
      },
    ]);
    expect(items.map((item) => [item.title, item.office, item.asOf])).toEqual([
      ["OH (special)", "Senate", "t1"],
      ["TX", "Senate", "t1"],
      ["AZ", "Governor", "t2"],
      ["AK", "House", "t3"],
    ]);
    expect(items[0]?.caller).toBe("civicAPI decision desk");
  });
});

describe("recordSightings", () => {
  it("marks calls present when the page opens as already in", () => {
    const sightings = recordSightings(undefined, [call("PA", "2026-11-04T07:00:00Z")]);
    expect(Object.values(sightings)).toEqual([{ asOf: "2026-11-04T07:00:00Z", isNew: false }]);
  });

  it("marks a later call as new, with the update it first arrived in", () => {
    const first = recordSightings(undefined, [call("PA", "2026-11-04T07:00:00Z")]);
    const next = recordSightings(first, [
      call("PA", "2026-11-04T07:01:00Z"),
      call("GA", "2026-11-04T07:01:00Z"),
    ]);
    expect(Object.values(next)).toEqual([
      { asOf: "2026-11-04T07:00:00Z", isNew: false },
      { asOf: "2026-11-04T07:01:00Z", isNew: true },
    ]);
  });
});

describe("feedEntries", () => {
  it("puts new calls first, most recent first, then the rest in their given order", () => {
    const opened = [call("AZ", "2026-11-04T07:00:00Z"), call("GA", "2026-11-04T07:00:00Z")];
    let sightings = recordSightings(undefined, opened);
    sightings = recordSightings(sightings, [...opened, call("ME", "2026-11-04T07:01:00Z")]);
    const now = [...opened, call("ME", "2026-11-04T07:01:00Z"), call("NE", "2026-11-04T07:02:00Z")];
    sightings = recordSightings(sightings, now);
    expect(feedEntries(now, sightings).map((entry) => entry.id)).toEqual(["NE", "ME", "AZ", "GA"]);
  });
});

describe("callsSignature", () => {
  it("changes when a call is added or its winner changes", () => {
    const base = callsSignature([call("PA", "t")]);
    expect(callsSignature([call("PA", "t2")])).toBe(base);
    expect(callsSignature([call("PA", "t"), call("GA", "t")])).not.toBe(base);
    expect(callsSignature([{ ...call("PA", "t"), winner: "B. Roe" }])).not.toBe(base);
  });
});
