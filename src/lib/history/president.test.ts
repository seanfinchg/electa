import { describe, expect, it } from "vitest";

import { nationalTotals, parsePresidentHistory, stateResults } from "@/lib/history/president.ts";

const file = {
  office: "president",
  source: "medsl-president",
  years: {
    "2020": {
      AA: {
        totalVotes: 1000,
        otherVotes: 50,
        candidates: [
          { name: "ANNA SMITH", party: "democratic", label: "Democrat", votes: 600 },
          { name: "BEN JONES", party: "republican", label: "Republican", votes: 350 },
        ],
      },
      BB: {
        totalVotes: 1000,
        candidates: [
          { name: "BEN JONES", party: "republican", label: "Republican", votes: 520 },
          { name: "ANNA SMITH", party: "democratic", label: "Democrat", votes: 470 },
          { name: "CARL LEE", party: "other", label: "Green", votes: 10 },
        ],
      },
    },
    "2016": {
      AA: {
        totalVotes: 10,
        candidates: [{ name: "DANA ROE", party: "independent", label: "Independent", votes: 10 }],
      },
    },
  },
};

const parse = () => {
  const history = parsePresidentHistory(JSON.stringify(file));
  if (!history.ok) throw new Error("fixture should parse");
  return history.years;
};

describe("parsePresidentHistory", () => {
  it("orders years newest first and derives shares and margins", () => {
    const [latest] = parse();
    expect(latest?.year).toBe(2020);
    const aa = latest?.states.find((state) => state.state === "AA");
    expect(aa?.candidates[0]).toMatchObject({
      name: "Anna Smith",
      partyLabel: "Democratic",
      share: 60,
    });
    expect(aa?.marginPoints).toBeCloseTo(25);
  });

  it("leaves the margin out with a single candidate", () => {
    expect(parse()[1]?.states[0]?.marginPoints).toBeUndefined();
  });

  it("reports a broken file as schema, never partial data", () => {
    expect(parsePresidentHistory("{")).toEqual({ ok: false, reason: "schema" });
    expect(parsePresidentHistory(JSON.stringify({ ...file, office: "senate" }))).toEqual({
      ok: false,
      reason: "schema",
    });
  });
});

describe("nationalTotals", () => {
  it("sums the states and lists candidates above 1% nationally", () => {
    const totals = nationalTotals(parse()[0] ?? { year: 0, states: [] });
    expect(totals.totalVotes).toBe(2000);
    expect(totals.candidates.map((c) => [c.name, c.votes])).toEqual([
      ["Anna Smith", 1070],
      ["Ben Jones", 870],
    ]);
    expect(totals.otherVotes).toBe(60);
  });
});

describe("stateResults", () => {
  it("returns a state's result in each year it has one, newest first", () => {
    expect(stateResults(parse(), "AA").map((row) => row.year)).toEqual([2020, 2016]);
    expect(stateResults(parse(), "BB").map((row) => row.year)).toEqual([2020]);
  });
});
