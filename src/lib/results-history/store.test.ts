import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Candidate, Race } from "@/lib/races/types.ts";
import { fileStore, isSafeRaceId } from "@/lib/results-history/store.ts";

const person = (name: string, votes: number): Candidate => ({
  name,
  votes,
  party: "other",
  partyLabel: "Other",
  incumbent: false,
});

const race = (ana: number, bo: number, status: Race["status"] = { kind: "not-called" }): Race => ({
  id: "2026-general-senate-GA",
  election: "2026-general",
  key: { office: "senate", state: "GA", special: false },
  name: "Georgia",
  candidates: [person("Ana", ana), person("Bo", bo)],
  status,
});

const record = (races: readonly Race[], asOf: string) => ({
  election: "2026-general" as const,
  office: "senate" as const,
  races,
  asOf,
});

let dir = "";
const logger = {
  warn: vi.fn<(message: string, fields?: Readonly<Record<string, unknown>>) => void>(),
};

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "electa-history-"));
  logger.warn.mockReset();
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("isSafeRaceId", () => {
  it("accepts Electa race ids and nothing that could leave the folder", () => {
    expect(isSafeRaceId("2026-general-house-PA-07")).toBe(true);
    expect(isSafeRaceId("../etc/passwd")).toBe(false);
    expect(isSafeRaceId("a/b")).toBe(false);
    expect(isSafeRaceId("")).toBe(false);
  });
});

describe("fileStore", () => {
  it("stores a snapshot only when the race changed", async () => {
    const store = fileStore(dir, logger);
    await store.record(record([race(10, 5)], "2026-11-04T03:00:00Z"));
    await store.record(record([race(10, 5)], "2026-11-04T03:01:00Z"));
    await store.record(record([race(20, 15)], "2026-11-04T03:02:00Z"));
    const history = await store.raceHistory("2026-general", "2026-general-senate-GA");
    expect(history.map((entry) => entry.asOf)).toEqual([
      "2026-11-04T03:00:00Z",
      "2026-11-04T03:02:00Z",
    ]);
  });

  it("carries on from what's on disk after a restart", async () => {
    await fileStore(dir, logger).record(record([race(10, 5)], "2026-11-04T03:00:00Z"));
    const restarted = fileStore(dir, logger);
    await restarted.record(record([race(10, 5)], "2026-11-04T03:01:00Z"));
    expect(await restarted.raceHistory("2026-general", "2026-general-senate-GA")).toHaveLength(1);
  });

  it("doesn't store data older than the last snapshot", async () => {
    const store = fileStore(dir, logger);
    await store.record(record([race(20, 15)], "2026-11-04T03:02:00Z"));
    await store.record(record([race(10, 5)], "2026-11-04T03:00:00Z"));
    expect(await store.raceHistory("2026-general", "2026-general-senate-GA")).toHaveLength(1);
  });

  it("keeps simultaneous refreshes from writing the same snapshot twice", async () => {
    const store = fileStore(dir, logger);
    await Promise.all([
      store.record(record([race(10, 5)], "2026-11-04T03:00:00Z")),
      store.record(record([race(10, 5)], "2026-11-04T03:00:00Z")),
    ]);
    expect(await store.raceHistory("2026-general", "2026-general-senate-GA")).toHaveLength(1);
  });

  it("records when each call was first seen", async () => {
    const store = fileStore(dir, logger);
    await store.record(record([race(10, 5)], "2026-11-04T03:00:00Z"));
    const call: Race["status"] = {
      kind: "called",
      call: { winner: person("Ana", 30), caller: "civicAPI decision desk" },
    };
    await store.record(record([race(30, 10, call)], "2026-11-04T03:05:00Z"));
    const index = await store.callIndex("2026-general", "senate");
    expect(index?.calls["2026-general-senate-GA"]).toMatchObject({
      winner: "Ana",
      firstSeen: "2026-11-04T03:05:00Z",
      atStart: false,
    });
  });

  it("returns nothing for a race or office it hasn't recorded", async () => {
    const store = fileStore(dir, logger);
    expect(await store.raceHistory("2026-general", "2026-general-senate-ZZ")).toEqual([]);
    expect(await store.callIndex("2026-general", "house")).toBeUndefined();
  });

  it("never reads outside its folder", async () => {
    const store = fileStore(dir, logger);
    expect(await store.raceHistory("2026-general", "../../secret")).toEqual([]);
  });

  it("skips and logs lines that don't parse", async () => {
    const races = path.join(dir, "results", "2026-general", "races");
    await mkdir(races, { recursive: true });
    const good = JSON.stringify({
      asOf: "2026-11-04T03:00:00Z",
      candidates: [],
      status: "not-called",
    });
    await writeFile(path.join(races, "2026-general-senate-GA.jsonl"), `${good}\nnot json\n{}\n`);
    const store = fileStore(dir, logger);
    expect(await store.raceHistory("2026-general", "2026-general-senate-GA")).toHaveLength(1);
    expect(logger.warn).toHaveBeenCalledWith("results history lines rejected", {
      file: path.join(races, "2026-general-senate-GA.jsonl"),
      rejected: 2,
    });
  });

  it("writes one JSON line per snapshot", async () => {
    const store = fileStore(dir, logger);
    await store.record(record([race(10, 5)], "2026-11-04T03:00:00Z"));
    const text = await readFile(
      path.join(dir, "results", "2026-general", "races", "2026-general-senate-GA.jsonl"),
      "utf8",
    );
    expect(text.trim().split("\n")).toHaveLength(1);
  });
});
