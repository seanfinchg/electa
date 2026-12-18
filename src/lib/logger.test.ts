import { describe, expect, it } from "vitest";

import { formatLine } from "@/lib/logger.ts";

describe("formatLine", () => {
  it("writes one JSON line with time, level, message and fields", () => {
    const line = formatLine("warn", "source unavailable", { source: "fec" }, new Date(0));
    expect(line.endsWith("\n")).toBe(true);
    expect(JSON.parse(line)).toEqual({
      at: "1970-01-01T00:00:00.000Z",
      level: "warn",
      message: "source unavailable",
      source: "fec",
    });
  });
});
