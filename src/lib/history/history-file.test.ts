import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseOfficeHistory } from "@/lib/history/history-file.ts";
import type { HistoryOffice } from "@/lib/history/schema.ts";

// The committed dataset itself (public/history, built by scripts/build-history.ts).
const committed = (office: HistoryOffice) =>
  readFileSync(new URL(`../../../public/history/${office}.json`, import.meta.url), "utf8");

describe("parseOfficeHistory", () => {
  it("reads every committed history file", () => {
    for (const office of ["senate", "house", "governor"] as const) {
      expect(parseOfficeHistory(committed(office), office).ok).toBe(true);
    }
  });

  it("gives every seat its results newest first", () => {
    const history = parseOfficeHistory(committed("senate"), "senate");
    const pennsylvania = history.ok ? history.seats["PA"] : undefined;
    const years = pennsylvania?.map((result) => result.year) ?? [];
    expect(years.length).toBeGreaterThan(10);
    expect(years).toEqual(years.toSorted((a, b) => b - a));
  });

  it("rejects a file for another office, a bad shape or broken JSON", () => {
    expect(parseOfficeHistory(committed("governor"), "senate")).toEqual({
      ok: false,
      reason: "schema",
    });
    expect(parseOfficeHistory('{"office":"house","seats":[]}', "house").ok).toBe(false);
    expect(parseOfficeHistory("{", "house").ok).toBe(false);
  });
});
