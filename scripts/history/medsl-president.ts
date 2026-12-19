// MIT Election Data and Science Lab's presidential file (1976–2024): one row per candidate per
// party line per state, votes only. Each state's result keeps the leading candidates (common.ts)
// and sums the rest. No winner is stored: a state's electors follow its popular vote except in
// Maine and Nebraska (district electors) and where electors broke ranks, which the file doesn't
// record, so pages show the popular vote only.
import type { PresidentFile, StoredStateResult } from "../../src/lib/history/president-schema.ts";
import { combineLines, isCandidateName, listCandidates } from "./common.ts";
import type { Row } from "./delimited.ts";
import { parseRows, RowSchema, toLine, type MedslRow } from "./medsl.ts";

// Ballots counted for no one: not votes for a candidate, so left out of every total.
const NOT_A_VOTE = /^(over ?votes?|under ?votes?|blank( ballots?)?|void|spoiled)$/i;

const SUFFIX = /\s+(JR\.?|SR\.?|II|III|IV)$/i;

// "BIDEN, JOSEPH R. JR" → "JOSEPH R. BIDEN JR"; names without a comma are kept as they are.
export const firstNameFirst = (name: string): string => {
  const clean = name.replaceAll('""', '"').trim();
  const comma = clean.indexOf(",");
  if (comma === -1) return clean;
  const last = clean.slice(0, comma).trim();
  const rest = clean.slice(comma + 1).trim();
  const suffix = SUFFIX.exec(rest);
  const given = suffix === null ? rest : rest.slice(0, suffix.index).trim();
  return [given, last, suffix?.[1]].filter((part) => part !== undefined && part !== "").join(" ");
};

const toStateResult = (rows: readonly MedslRow[]): StoredStateResult | undefined => {
  const counted = rows.filter((row) => !NOT_A_VOTE.test(row.candidate.trim()));
  // Named rows count as candidates even when flagged write-in: the flag is set on every row of
  // DC's 2020 result, ballot candidates included. Small write-ins fall below the listing share.
  const real = counted.filter((row) => isCandidateName(row.candidate));
  const uncounted = counted
    .filter((row) => !real.includes(row))
    .reduce((sum, row) => sum + row.candidatevotes, 0);
  const totalVotes = counted.reduce((sum, row) => sum + row.candidatevotes, 0);
  const lines = combineLines(
    real.map((row) => ({ ...toLine(row), name: firstNameFirst(row.candidate) })),
  );
  const { candidates, otherVotes } = listCandidates(lines, uncounted, totalVotes);
  const withVotes = candidates.flatMap(({ name, party, label, votes }) =>
    votes === undefined ? [] : [{ name, party, label, votes }],
  );
  if (withVotes.length === 0) return undefined;
  return {
    totalVotes,
    ...(otherVotes === undefined ? {} : { otherVotes }),
    candidates: withVotes,
  };
};

export const medslPresident = (rows: readonly Row[]): PresidentFile => {
  const parsed = parseRows(rows, RowSchema);
  const groups = new Map<string, MedslRow[]>();
  for (const row of parsed) {
    const key = `${row.year}|${row.state_po}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const years: Record<string, Record<string, StoredStateResult>> = {};
  for (const [key, stateRows] of [...groups.entries()].toSorted(([a], [b]) => a.localeCompare(b))) {
    const [year = "", state = ""] = key.split("|");
    const result = toStateResult(stateRows);
    if (result !== undefined) (years[year] ??= {})[state] = result;
  }
  return { office: "president", source: "medsl-president", years };
};
