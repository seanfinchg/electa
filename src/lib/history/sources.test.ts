import { describe, expect, it } from "vitest";

import { sourcesOf } from "@/lib/history/sources.ts";

describe("sourcesOf", () => {
  it("names each dataset once, oldest coverage first", () => {
    const sources = sourcesOf([
      { source: "cks-candidates" },
      { source: "medsl-senate" },
      { source: "cks-candidates" },
    ]);
    expect(sources.map((source) => source.id)).toEqual(["medsl-senate", "cks-candidates"]);
  });

  it("puts the House's 1976–2004 dataset before the newer one", () => {
    const sources = sourcesOf([{ source: "cks-candidates" }, { source: "medsl-house" }]);
    expect(sources.map((source) => source.id)).toEqual(["medsl-house", "cks-candidates"]);
  });

  it("credits both parts of the governor archive before the newer dataset", () => {
    const sources = sourcesOf([
      { source: "cks-candidates" },
      { source: "ciftci-wikipedia" },
      { source: "ciftci" },
    ]);
    expect(sources.map((source) => [source.id, source.licence])).toEqual([
      ["ciftci", "CC BY 4.0"],
      ["ciftci-wikipedia", "CC BY-SA 4.0"],
      ["cks-candidates", "CC0 1.0"],
    ]);
  });
});
