import { describe, expect, it } from "vitest";

import { parseDelimited } from "./delimited.ts";

describe("parseDelimited", () => {
  it("reads CSV with quoted commas and doubled quotes", () => {
    const rows = parseDelimited(
      'year,candidate,votes\r\n1976,"BUBAR, BENJAMIN ""BEN""",6669\r\n',
      ",",
    );
    expect(rows).toEqual([{ year: "1976", candidate: 'BUBAR, BENJAMIN "BEN"', votes: "6669" }]);
  });

  it("reads Dataverse tab exports and keeps empty fields", () => {
    const rows = parseDelimited('year\tstate\tdist\n2006.0\t"AK"\t\n', "\t");
    expect(rows).toEqual([{ year: "2006.0", state: "AK", dist: "" }]);
  });

  it("joins a quoted field that spans lines", () => {
    const rows = parseDelimited('a,b\n"one\ntwo",3\n', ",");
    expect(rows).toEqual([{ a: "one\ntwo", b: "3" }]);
  });

  it("returns nothing for an empty file", () => {
    expect(parseDelimited("", ",")).toEqual([]);
  });
});
