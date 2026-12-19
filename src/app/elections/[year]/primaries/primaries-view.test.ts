import { describe, expect, it } from "vitest";

import {
  contestDateText,
  formatMonth,
  parsePrimaryYear,
  primarySources,
  primaryText,
} from "@/app/elections/[year]/primaries/primaries-view.ts";
import { statePrimaries } from "@/lib/schedule/primaries.ts";

describe("parsePrimaryYear", () => {
  it("accepts 2027 and 2028 only", () => {
    expect(parsePrimaryYear("2028")).toBe(2028);
    expect(parsePrimaryYear("2026")).toBeUndefined();
  });
});

describe("contestDateText", () => {
  it("says a missing date isn't set rather than guessing one", () => {
    expect(contestDateText(undefined)).toBe("Date not set");
    expect(contestDateText("2028-01-22")).toBe("Saturday, January 22, 2028");
  });
});

describe("formatMonth", () => {
  it("names the month whatever the visitor's time zone", () => {
    expect(formatMonth("2027-08")).toBe("August 2027");
  });
});

describe("primaryText", () => {
  it("names the contest and the kind of primary", () => {
    const [, , , runoff] = statePrimaries(2027);
    expect(runoff && primaryText(runoff)).toBe("Mississippi governor: primary runoff, if needed");
  });

  it("marks a contest known only from a news report as expected", () => {
    const [, , minnesota] = statePrimaries(2027);
    expect(minnesota && primaryText(minnesota)).toBe(
      "Minnesota Senate (special, class I): primary (expected, not yet published by the state)",
    );
  });
});

describe("primarySources", () => {
  it("cites the party calendars and New Hampshire's law in 2028, each once", () => {
    const ids = primarySources(2028).map((source) => source.id);
    expect(ids).toEqual(["dnc-2028-calendar", "kttc-rnc-2028", "nh-rsa-653-9"]);
  });

  it("cites the state calendars in 2027", () => {
    expect(primarySources(2027).map((source) => source.id)).toContain("ms-sos-2026-2027");
  });
});
