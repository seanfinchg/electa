import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { ElectionId } from "@/lib/elections.ts";
import type { Office, Race } from "@/lib/races/types.ts";
import {
  CallIndexSchema,
  RaceSnapshotSchema,
  resultSignature,
  toSnapshot,
  updateCallIndex,
  type CallIndex,
  type RaceSnapshot,
} from "@/lib/results-history/snapshot.ts";

// The results history store (E-20, DECISIONS D-21): plain files under one data directory.
//
//   <dir>/results/<election>/races/<race id>.jsonl   one snapshot per line, appended on change
//   <dir>/results/<election>/calls-<office>.json     when each call was first seen
//
// One Node process serves the app (standalone output), so writes are queued in-process; a line
// is appended only when the race's result changed since the last stored line.

type Logger = { warn: (message: string, fields?: Readonly<Record<string, unknown>>) => void };

export type RecordInput = {
  election: ElectionId;
  office: Office;
  races: readonly Race[];
  // The source's update time for this data.
  asOf: string;
};

export type ResultsStore = {
  record: (input: RecordInput) => Promise<void>;
  raceHistory: (election: ElectionId, raceId: string) => Promise<RaceSnapshot[]>;
  callIndex: (election: ElectionId, office: Office) => Promise<CallIndex | undefined>;
};

// Race ids become file names, and some arrive from URLs: only Electa's own id characters pass.
const SAFE_ID = /^[A-Za-z0-9-]{1,80}$/;
export const isSafeRaceId = (id: string): boolean => SAFE_ID.test(id);

const isMissing = (error: unknown): boolean =>
  error instanceof Error && Object.hasOwn(error, "code") && Reflect.get(error, "code") === "ENOENT";

const readText = async (file: string): Promise<string | undefined> => {
  try {
    return await readFile(file, "utf8");
  } catch (error: unknown) {
    if (isMissing(error)) return undefined;
    throw error;
  }
};

const parseLines = (text: string, file: string, logger: Logger): RaceSnapshot[] => {
  const lines = text.split("\n").filter((line) => line.trim() !== "");
  const snapshots: RaceSnapshot[] = [];
  let rejected = 0;
  for (const line of lines) {
    const parsed = RaceSnapshotSchema.safeParse(safeJson(line));
    if (parsed.success) snapshots.push(parsed.data);
    else rejected++;
  }
  if (rejected > 0) logger.warn("results history lines rejected", { file, rejected });
  return snapshots;
};

const safeJson = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    // An unparseable line fails the schema below and is counted as rejected.
    return undefined;
  }
};

export const fileStore = (dir: string, logger: Logger): ResultsStore => {
  const electionDir = (election: ElectionId) => path.join(dir, "results", election);
  const raceFile = (election: ElectionId, raceId: string) =>
    path.join(electionDir(election), "races", `${raceId}.jsonl`);
  const callFile = (election: ElectionId, office: Office) =>
    path.join(electionDir(election), `calls-${office}.json`);

  // The last stored line per race file, read from disk once and then kept in memory.
  const lastStored = new Map<string, { signature: string; asOf: string } | undefined>();
  let queue: Promise<void> = Promise.resolve();

  const raceHistory = async (election: ElectionId, raceId: string): Promise<RaceSnapshot[]> => {
    if (!isSafeRaceId(raceId)) return [];
    const file = raceFile(election, raceId);
    const text = await readText(file);
    return text === undefined ? [] : parseLines(text, file, logger);
  };

  const callIndex = async (election: ElectionId, office: Office) => {
    const file = callFile(election, office);
    const text = await readText(file);
    if (text === undefined) return undefined;
    const parsed = CallIndexSchema.safeParse(safeJson(text));
    if (!parsed.success) logger.warn("results history call index rejected", { file });
    return parsed.success ? parsed.data : undefined;
  };

  const lastLine = async (election: ElectionId, raceId: string) => {
    const file = raceFile(election, raceId);
    if (!lastStored.has(file)) {
      const last = (await raceHistory(election, raceId)).at(-1);
      lastStored.set(
        file,
        last === undefined ? undefined : { signature: resultSignature(last), asOf: last.asOf },
      );
    }
    return lastStored.get(file);
  };

  // Unchanged results aren't stored again, and data older than the last line (a stale cached
  // response arriving late) isn't stored at all.
  const shouldAppend = async (election: ElectionId, snapshot: RaceSnapshot, raceId: string) => {
    const last = await lastLine(election, raceId);
    if (last === undefined) return true;
    if (Date.parse(snapshot.asOf) <= Date.parse(last.asOf)) return false;
    return last.signature !== resultSignature(snapshot);
  };

  const appendChanged = async (input: RecordInput) => {
    await mkdir(path.join(electionDir(input.election), "races"), { recursive: true });
    for (const race of input.races) {
      if (!isSafeRaceId(race.id)) continue;
      const snapshot = toSnapshot(race, input.asOf);
      if (!(await shouldAppend(input.election, snapshot, race.id))) continue;
      const file = raceFile(input.election, race.id);
      await appendFile(file, `${JSON.stringify(snapshot)}\n`, "utf8");
      lastStored.set(file, { signature: resultSignature(snapshot), asOf: snapshot.asOf });
    }
  };

  const writeCalls = async (input: RecordInput) => {
    const previous = await callIndex(input.election, input.office);
    const next = updateCallIndex(previous, input.races, input.asOf);
    if (next === previous) return;
    const file = callFile(input.election, input.office);
    // Write then rename, so a reader never sees half a file.
    await writeFile(`${file}.tmp`, JSON.stringify(next), "utf8");
    await rename(`${file}.tmp`, file);
  };

  const record = (input: RecordInput): Promise<void> => {
    const run = queue.then(async () => {
      await appendChanged(input);
      await writeCalls(input);
    });
    // Keep the queue going after a failure; the caller still sees this run's error.
    queue = run.catch(() => undefined);
    return run;
  };

  return { record, raceHistory, callIndex };
};
