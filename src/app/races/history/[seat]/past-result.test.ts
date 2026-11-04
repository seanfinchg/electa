import { describe, expect, it } from "vitest";

import {
  barCandidates,
  outcomeText,
  resultHeading,
} from "@/app/races/history/[seat]/past-result.ts";
import { toPastResult } from "@/lib/history/seat.ts";

const past = toPastResult({
  year: 2020,
  special: true,
  runoff: true,
  totalVotes: 1000,
  candidates: [
    { name: "JANE DOE", party: "democratic", label: "Democratic", votes: 512, won: true },
    { name: "JOHN ROE", party: "republican", label: "Republican", votes: 488 },
  ],
  outcome: "won",
  source: "cks-candidates",
});

describe("resultHeading", () => {
  it("names the year and the kind of election", () => {
    expect(resultHeading(past)).toBe("2020 special runoff");
    expect(resultHeading({ ...past, special: false, runoff: false })).toBe("2020");
  });
});

describe("outcomeText", () => {
  it("names the winner, party and margin", () => {
    expect(outcomeText(past)).toBe("Won by Jane Doe (Democratic), 2.4 points ahead of John Roe");
  });

  it("says 1 point, not 1 points", () => {
    const close =
      past.outcome.kind === "won"
        ? { ...past, outcome: { ...past.outcome, marginPoints: 1 } }
        : past;
    expect(outcomeText(close)).toContain("1 point ahead");
  });

  it("says plainly when no winner is shown", () => {
    expect(outcomeText({ ...past, outcome: { kind: "no-winner" } })).toBe(
      "The source records no winner for this race",
    );
    expect(outcomeText({ ...past, outcome: { kind: "runoff-not-included" } })).toContain(
      "no winner is shown",
    );
  });
});

describe("barCandidates", () => {
  it("passes shares through as bar percentages", () => {
    expect(barCandidates(past)[0]).toMatchObject({ name: "Jane Doe", percent: 51.2, winner: true });
  });
});
