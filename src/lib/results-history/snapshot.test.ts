import { describe, expect, it } from "vitest";

import type { Candidate, Race } from "@/lib/races/types.ts";
import {
  RaceSnapshotSchema,
  resultSignature,
  toSnapshot,
  updateCallIndex,
} from "@/lib/results-history/snapshot.ts";

const person = (name: string, votes: number, percent: number): Candidate => ({
  name,
  votes,
  percent,
  party: name === "Ana" ? "democratic" : "republican",
  partyLabel: name === "Ana" ? "Democratic" : "Republican",
  incumbent: false,
});

const race = (overrides: Partial<Race> = {}): Race => ({
  id: "2026-general-senate-GA",
  election: "2026-general",
  key: { office: "senate", state: "GA", special: false },
  name: "Georgia",
  candidates: [person("Ana", 600, 60), person("Bo", 400, 40)],
  percentReporting: 50,
  status: { kind: "not-called" },
  ...overrides,
});

const called = (winner: Candidate): Race["status"] => ({
  kind: "called",
  call: { winner, caller: "civicAPI decision desk" },
});

describe("toSnapshot", () => {
  it("keeps the count, shares, reporting and call", () => {
    const snapshot = toSnapshot(
      race({ status: called(person("Ana", 600, 60)) }),
      "2026-11-04T03:00:00Z",
    );
    expect(snapshot).toEqual({
      asOf: "2026-11-04T03:00:00Z",
      percentExpected: 50,
      candidates: [
        { name: "Ana", party: "democratic", votes: 600, percent: 60 },
        { name: "Bo", party: "republican", votes: 400, percent: 40 },
      ],
      status: "called",
      winner: "Ana",
      caller: "civicAPI decision desk",
    });
    expect(RaceSnapshotSchema.parse(snapshot)).toEqual(snapshot);
  });

  it("leaves out what the source didn't report", () => {
    const { percentReporting: _reporting, ...unreported } = race();
    const ana: Candidate = { name: "Ana", party: "democratic", partyLabel: "D", incumbent: false };
    const snapshot = toSnapshot({ ...unreported, candidates: [ana] }, "2026-11-04T03:00:00Z");
    expect(snapshot).not.toHaveProperty("percentExpected");
    expect(snapshot.candidates[0]).not.toHaveProperty("votes");
  });
});

describe("resultSignature", () => {
  it("ignores the time, so an unchanged refresh matches", () => {
    const first = toSnapshot(race(), "2026-11-04T03:00:00Z");
    const second = toSnapshot(race(), "2026-11-04T03:01:00Z");
    expect(resultSignature(first)).toBe(resultSignature(second));
  });

  it("changes when the count does", () => {
    const first = toSnapshot(race(), "2026-11-04T03:00:00Z");
    const second = toSnapshot(race({ percentReporting: 51 }), "2026-11-04T03:01:00Z");
    expect(resultSignature(first)).not.toBe(resultSignature(second));
  });
});

describe("updateCallIndex", () => {
  const ana = person("Ana", 600, 60);

  it("marks calls in the first recorded data as already made", () => {
    const index = updateCallIndex(
      undefined,
      [race({ status: called(ana) })],
      "2026-11-04T03:00:00Z",
    );
    expect(index.recordingSince).toBe("2026-11-04T03:00:00Z");
    expect(index.calls["2026-general-senate-GA"]).toEqual({
      winner: "Ana",
      caller: "civicAPI decision desk",
      firstSeen: "2026-11-04T03:00:00Z",
      atStart: true,
    });
  });

  it("stamps a call that appears later with the data it first appeared in", () => {
    const start = updateCallIndex(undefined, [race()], "2026-11-04T03:00:00Z");
    const later = updateCallIndex(start, [race({ status: called(ana) })], "2026-11-04T03:05:00Z");
    expect(later.calls["2026-general-senate-GA"]).toMatchObject({
      firstSeen: "2026-11-04T03:05:00Z",
      atStart: false,
    });
    expect(later.recordingSince).toBe("2026-11-04T03:00:00Z");
  });

  it("keeps the first sighting while the call stands", () => {
    const first = updateCallIndex(undefined, [race()], "2026-11-04T03:00:00Z");
    const seen = updateCallIndex(first, [race({ status: called(ana) })], "2026-11-04T03:05:00Z");
    const again = updateCallIndex(seen, [race({ status: called(ana) })], "2026-11-04T03:10:00Z");
    expect(again.calls["2026-general-senate-GA"]?.firstSeen).toBe("2026-11-04T03:05:00Z");
  });

  it("treats a changed winner as a new call and drops a withdrawn one", () => {
    const first = updateCallIndex(
      undefined,
      [race({ status: called(ana) })],
      "2026-11-04T03:00:00Z",
    );
    const changed = updateCallIndex(
      first,
      [race({ status: called(person("Bo", 400, 40)) })],
      "2026-11-04T03:05:00Z",
    );
    expect(changed.calls["2026-general-senate-GA"]).toMatchObject({ winner: "Bo", atStart: false });
    const withdrawn = updateCallIndex(changed, [race()], "2026-11-04T03:10:00Z");
    expect(withdrawn.calls).toEqual({});
  });

  it("ignores data older than what it already holds", () => {
    const first = updateCallIndex(undefined, [race()], "2026-11-04T03:05:00Z");
    expect(updateCallIndex(first, [race({ status: called(ana) })], "2026-11-04T03:00:00Z")).toBe(
      first,
    );
  });
});
