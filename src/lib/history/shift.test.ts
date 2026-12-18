import { describe, expect, it } from "vitest";

import { toPastResult, type PastResult } from "@/lib/history/seat.ts";
import {
  marginText,
  officeShifts,
  partyFlips,
  partyMargin,
  shiftText,
  shiftYears,
  summarizeShifts,
  type SeatShift,
} from "@/lib/history/shift.ts";

type Options = {
  year: number;
  dem?: number;
  rep?: number;
  senateClass?: 1 | 2 | 3;
  special?: true;
  runoff?: true;
};

// A synthetic two-candidate race out of 100 votes (plus any votes neither candidate got); the
// candidate with more votes is the winner.
const result = ({ year, dem, rep, senateClass, special, runoff }: Options): PastResult =>
  toPastResult({
    year,
    ...(senateClass === undefined ? {} : { senateClass }),
    ...(special === undefined ? {} : { special }),
    ...(runoff === undefined ? {} : { runoff }),
    totalVotes: 100,
    candidates: [
      ...(dem === undefined
        ? []
        : [{ name: "JANE DOE", party: "democratic" as const, label: "Democratic", votes: dem }]),
      ...(rep === undefined
        ? []
        : [{ name: "JOHN ROE", party: "republican" as const, label: "Republican", votes: rep }]),
    ]
      .toSorted((a, b) => b.votes - a.votes)
      .map((candidate, index) => (index === 0 ? { ...candidate, won: true as const } : candidate)),
    outcome: dem === undefined || rep === undefined ? "unopposed" : "won",
    source: "cks-candidates",
  });

describe("partyMargin", () => {
  it("is the Democratic share minus the Republican share of all votes", () => {
    expect(partyMargin(result({ year: 2020, dem: 45, rep: 50 }))).toBeCloseTo(-5);
  });

  it("is undefined when a party has no candidate", () => {
    expect(partyMargin(result({ year: 2020, dem: 80 }))).toBeUndefined();
  });
});

describe("officeShifts", () => {
  it("compares a Senate seat with the same class six years earlier", () => {
    const seats = {
      PA: [
        result({ year: 2018, senateClass: 1, dem: 55, rep: 43 }),
        result({ year: 2016, senateClass: 3, dem: 47, rep: 49 }),
        result({ year: 2012, senateClass: 1, dem: 53, rep: 45 }),
      ],
    };
    const [shift] = officeShifts(seats, "senate", 2018);
    expect(shift?.previous?.year).toBe(2012);
    expect(shift?.comparison.kind === "compared" && shift.comparison.shift).toBeCloseTo(4);
  });

  it("skips specials and runoffs when picking the elections to compare", () => {
    const seats = {
      GA: [
        result({ year: 2020, dem: 48, rep: 50 }),
        result({ year: 2020, runoff: true, dem: 51, rep: 49 }),
        result({ year: 2017, special: true, dem: 40, rep: 60 }),
        result({ year: 2016, dem: 45, rep: 53 }),
      ],
    };
    const [shift] = officeShifts(seats, "governor", 2020);
    expect(shift?.current.runoff).toBe(false);
    expect(shift?.previous?.year).toBe(2016);
  });

  it("compares a House district with two years earlier only on the same census lines", () => {
    const seats = {
      "OH-01": [
        result({ year: 2022, dem: 52, rep: 48 }),
        result({ year: 2020, dem: 45, rep: 52 }),
        result({ year: 2018, dem: 47, rep: 51 }),
      ],
    };
    expect(officeShifts(seats, "house", 2022)[0]?.comparison).toMatchObject({
      kind: "not-compared",
      reason: "lines-changed",
    });
    expect(officeShifts(seats, "house", 2020)[0]?.comparison.kind).toBe("compared");
  });

  it("says why an uncontested seat isn't compared and keeps no margin for it", () => {
    const seats = {
      "TX-01": [result({ year: 2020, rep: 90 }), result({ year: 2018, dem: 30, rep: 70 })],
    };
    expect(officeShifts(seats, "house", 2020)[0]?.comparison).toEqual({
      kind: "not-compared",
      reason: "not-two-party",
    });
  });

  it("marks a seat with no earlier election", () => {
    const seats = { VT: [result({ year: 2006, dem: 41, rep: 56 })] };
    expect(officeShifts(seats, "governor", 2006)[0]?.comparison).toMatchObject({
      kind: "not-compared",
      reason: "no-previous",
    });
  });

  it("lists seats alphabetically and leaves out seats with no race that year", () => {
    const seats = {
      WY: [result({ year: 2018, dem: 30, rep: 70 })],
      AK: [result({ year: 2018, dem: 40, rep: 50 })],
      CA: [result({ year: 2016, dem: 60, rep: 40 })],
    };
    expect(officeShifts(seats, "governor", 2018).map((shift) => shift.seat)).toEqual(["AK", "WY"]);
  });
});

describe("shiftYears", () => {
  it("lists years with at least one compared seat, newest first", () => {
    const seats = {
      OR: [
        result({ year: 2022, dem: 47, rep: 44 }),
        result({ year: 2018, dem: 50, rep: 44 }),
        result({ year: 2014, dem: 50, rep: 44 }),
      ],
    };
    expect(shiftYears(seats, "governor")).toEqual([2022, 2018]);
  });
});

const compared = (shift: number): SeatShift => ({
  seat: "XX",
  current: result({ year: 2020, dem: 50, rep: 50 }),
  comparison: { kind: "compared", fromMargin: 0, toMargin: shift, shift },
});

describe("summarizeShifts", () => {
  it("counts seats by direction and takes the median shift", () => {
    const summary = summarizeShifts([compared(-4), compared(1), compared(-2), compared(0.01)]);
    expect(summary).toMatchObject({ compared: 4, towardDemocrats: 1, towardRepublicans: 2 });
    expect(summary.medianShift).toBeCloseTo(-0.995);
  });

  it("has no median when nothing was compared", () => {
    expect(summarizeShifts([]).medianShift).toBeUndefined();
  });
});

describe("marginText", () => {
  it("names the leading party and its lead", () => {
    expect(marginText(5.24)).toBe("D+5.2");
    expect(marginText(-0.3)).toBe("R+0.3");
  });

  it("calls a margin that rounds to zero even", () => {
    expect(marginText(0.04)).toBe("Even");
  });
});

describe("shiftText", () => {
  it("says the size and direction of the shift", () => {
    expect(shiftText(-6.53)).toBe("6.5 points toward Republicans");
    expect(shiftText(1)).toBe("1.0 point toward Democrats");
  });

  it("says no change when it rounds to zero", () => {
    expect(shiftText(-0.01)).toBe("No change");
  });
});

describe("partyFlips", () => {
  it("lists seats whose winning party changed, with both parties", () => {
    const seats = {
      AZ: [result({ year: 2018, dem: 50, rep: 48 }), result({ year: 2012, dem: 46, rep: 49 })],
      UT: [result({ year: 2018, dem: 30, rep: 62 }), result({ year: 2012, dem: 30, rep: 65 })],
    };
    expect(partyFlips(officeShifts(seats, "governor", 2018))).toEqual([
      { seat: "AZ", from: "republican", to: "democratic", previousYear: 2012 },
    ]);
  });

  it("doesn't count a House district on new lines as changing hands", () => {
    const seats = {
      "OH-01": [result({ year: 2022, dem: 52, rep: 48 }), result({ year: 2020, dem: 45, rep: 52 })],
    };
    expect(partyFlips(officeShifts(seats, "house", 2022))).toEqual([]);
  });
});
