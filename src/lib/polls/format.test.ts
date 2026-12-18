import { afterEach, describe, expect, it, vi } from "vitest";

import {
  formatFieldDates,
  formatMarginOfError,
  formatSample,
  formatShare,
  formatShortDate,
  populationLong,
} from "@/lib/polls/format.ts";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("formatSample", () => {
  it("shows the size and population when given", () => {
    expect(formatSample({ sampleSize: 1011, population: "lv" })).toBe("1,011 LV");
  });

  it("shows only what the source gives", () => {
    expect(formatSample({ population: "rv" })).toBe("RV");
    expect(formatSample({ sampleSize: 600 })).toBe("600");
    expect(formatSample({})).toBe("Not given");
  });
});

describe("populationLong", () => {
  it("spells out each population", () => {
    expect(populationLong("lv")).toBe("likely voters");
    expect(populationLong("a")).toBe("adults");
  });
});

describe("formatFieldDates", () => {
  it("shortens ranges within a month and across months", () => {
    expect(formatFieldDates({ startDate: "2026-10-24", endDate: "2026-10-28" })).toBe(
      "Oct 24 – 28, 2026",
    );
    expect(formatFieldDates({ startDate: "2026-09-29", endDate: "2026-10-09" })).toBe(
      "Sep 29 – Oct 9, 2026",
    );
  });

  it("shows one day once and spells out ranges across years", () => {
    expect(formatFieldDates({ startDate: "2026-10-27", endDate: "2026-10-27" })).toBe(
      "Oct 27, 2026",
    );
    expect(formatFieldDates({ startDate: "2025-12-30", endDate: "2026-01-04" })).toBe(
      "Dec 30, 2025 – Jan 4, 2026",
    );
  });

  it("keeps the calendar day in New York and Los Angeles", () => {
    for (const tz of ["America/New_York", "America/Los_Angeles"]) {
      vi.stubEnv("TZ", tz);
      expect(formatFieldDates({ startDate: "2026-11-01", endDate: "2026-11-01" })).toBe(
        "Nov 1, 2026",
      );
      expect(formatShortDate("2026-11-01")).toBe("Nov 1");
    }
  });
});

describe("formatShare", () => {
  it("keeps the source's precision", () => {
    expect(formatShare(50)).toBe("50%");
    expect(formatShare(50.5)).toBe("50.5%");
  });
});

describe("formatMarginOfError", () => {
  it("is shown only when the source gives one", () => {
    expect(formatMarginOfError({ marginOfError: 3.1 })).toBe("±3.1");
    expect(formatMarginOfError({})).toBeUndefined();
  });
});
