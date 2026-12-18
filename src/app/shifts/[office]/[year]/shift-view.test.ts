import { describe, expect, it } from "vitest";

import {
  flipLabel,
  flipSummary,
  historyLink,
  isShiftOffice,
  orderFlips,
  medianSentence,
  rowMargins,
  seatName,
  shiftBucket,
  shiftLabel,
  shiftLegend,
  shiftShapeStyles,
  tableOrder,
} from "@/app/shifts/[office]/[year]/shift-view.ts";
import { toPastResult } from "@/lib/history/seat.ts";
import type { SeatShift } from "@/lib/history/shift.ts";

// Synthetic results: the votes don't matter here, only the comparison attached to each seat.
const race = (year: number) =>
  toPastResult({
    year,
    totalVotes: 100,
    candidates: [
      { name: "JANE DOE", party: "democratic", label: "Democratic", votes: 50, won: true },
      { name: "JOHN ROE", party: "republican", label: "Republican", votes: 50 },
    ],
    outcome: "won",
    source: "cks-candidates",
  });

const compared = (seat: string, shift: number): SeatShift => ({
  seat,
  current: race(2020),
  previous: race(2016),
  comparison: { kind: "compared", fromMargin: 2, toMargin: 2 + shift, shift },
});

const notCompared = (seat: string): SeatShift => ({
  seat,
  current: race(2020),
  comparison: { kind: "not-compared", reason: "no-previous" },
});

describe("isShiftOffice", () => {
  it("accepts the three history offices only", () => {
    expect(isShiftOffice("house")).toBe(true);
    expect(isShiftOffice("president")).toBe(false);
  });
});

describe("shiftBucket", () => {
  it("sorts shifts by direction and whether they reach ten points", () => {
    expect(shiftBucket(compared("PA", 12))).toBe("dem");
    expect(shiftBucket(compared("PA", 3))).toBe("dem-soft");
    expect(shiftBucket(compared("PA", -10))).toBe("rep");
    expect(shiftBucket(compared("PA", -0.4))).toBe("rep-soft");
  });

  it("separates no change from not compared", () => {
    expect(shiftBucket(compared("PA", 0.01))).toBe("no-change");
    expect(shiftBucket(notCompared("PA"))).toBe("not-compared");
  });
});

describe("shiftLegend", () => {
  it("counts each bucket that occurs, in a fixed order, hatching not compared", () => {
    const legend = shiftLegend([
      compared("PA", -3),
      notCompared("OH"),
      compared("MI", 15),
      compared("WI", -2),
    ]);
    expect(legend).toEqual([
      { tone: "dem", label: "10+ points toward Democrats", count: 1 },
      { tone: "rep-soft", label: "Under 10 points toward Republicans", count: 2 },
      { tone: "uncalled", label: "Not compared", count: 1, hatched: true },
    ]);
  });
});

describe("shiftLabel", () => {
  it("names the state, the shift and both margins", () => {
    expect(shiftLabel(compared("PA", -5), "senate")).toBe(
      "Pennsylvania: 5.0 points toward Republicans, from D+2.0 in 2016 to R+3.0.",
    );
  });

  it("says why a seat isn't compared", () => {
    expect(shiftLabel(notCompared("OH-01"), "house")).toBe(
      "OH-01: not compared. No earlier election for this seat in the data.",
    );
  });
});

describe("shiftShapeStyles", () => {
  it("links every state to its history and hatches seats not compared", () => {
    const styles = shiftShapeStyles([compared("PA", 4), notCompared("OH")], "governor");
    expect(styles["PA"]).toMatchObject({ tone: "dem-soft", href: "/races/history/governor-PA" });
    expect(styles["OH"]).toMatchObject({ tone: "uncalled", pattern: "hatch" });
  });
});

describe("historyLink", () => {
  it("points at the seat's history page", () => {
    expect(historyLink("house", "WY-AL")).toBe("/races/history/house-WY-AL");
  });
});

describe("seatName", () => {
  it("uses the state name for statewide seats and the district title for the House", () => {
    expect(seatName("senate", "NY")).toBe("New York");
    expect(seatName("house", "NY-03")).toBe("New York's 3rd congressional district");
  });
});

describe("rowMargins", () => {
  it("shows both margins with the earlier year", () => {
    expect(rowMargins(compared("PA", -5))).toEqual({ last: "D+2.0 (2016)", current: "R+3.0" });
  });

  it("keeps this year's margin for a seat with no comparison", () => {
    expect(
      rowMargins({
        ...notCompared("PA"),
        comparison: { kind: "not-compared", reason: "no-previous", currentMargin: 4 },
      }),
    ).toEqual({ last: "–", current: "D+4.0" });
    expect(rowMargins(notCompared("PA"))).toEqual({ last: "–", current: "–" });
  });
});

describe("medianSentence", () => {
  it("names the median shift with the party capitalised", () => {
    expect(medianSentence(-8.4)).toBe(" The middle seat shifted 8.4 points toward Republicans.");
  });

  it("says no change, or nothing when no seat was compared", () => {
    expect(medianSentence(0)).toBe(" The middle seat didn't change.");
    expect(medianSentence(undefined)).toBe("");
  });
});

describe("tableOrder", () => {
  it("sorts states by name, not postal code", () => {
    const order = tableOrder([compared("MO", 1), compared("MS", 1)], "senate");
    expect(order.map((shift) => shift.seat)).toEqual(["MS", "MO"]);
  });

  it("keeps House districts in seat order", () => {
    const order = tableOrder([compared("MO-01", 1), compared("MS-01", 1)], "house");
    expect(order.map((shift) => shift.seat)).toEqual(["MO-01", "MS-01"]);
  });
});

describe("flipSummary", () => {
  it("counts flips by direction, most first", () => {
    expect(
      flipSummary([
        { seat: "AZ", from: "republican", to: "democratic", previousYear: 2014 },
        { seat: "OH", from: "democratic", to: "republican", previousYear: 2018 },
        { seat: "MT", from: "democratic", to: "republican", previousYear: 2018 },
      ]),
    ).toBe(
      "3 seats changed party: 2 from Democratic to Republican, 1 from Republican to Democratic.",
    );
  });

  it("says when no seat changed party", () => {
    expect(flipSummary([])).toBe("No seat changed party.");
  });
});

describe("flipLabel", () => {
  it("names the seat, both parties and the previous election", () => {
    expect(
      flipLabel(
        { seat: "AZ", from: "republican", to: "democratic", previousYear: 2014 },
        "governor",
      ),
    ).toBe("Arizona: Republican to Democratic (previous election 2014)");
  });
});

const flip = (seat: string) => ({
  seat,
  from: "democratic" as const,
  to: "republican" as const,
  previousYear: 2018,
});

describe("orderFlips", () => {
  it("sorts statewide flips by state name", () => {
    expect(orderFlips([flip("MO"), flip("MS")], "senate").map((each) => each.seat)).toEqual([
      "MS",
      "MO",
    ]);
  });
});
