import { describe, expect, it } from "vitest";

import { nextShapeId, tabStopId } from "@/components/map/map-focus.ts";

const ids = ["AK", "AL", "AZ"];

describe("tabStopId", () => {
  it("keeps the tab stop on the last focused shape while it is reachable", () => {
    expect(tabStopId(ids, "AL")).toBe("AL");
  });

  it("falls back to the first shape", () => {
    expect(tabStopId(ids, undefined)).toBe("AK");
    expect(tabStopId(ids, "TX")).toBe("AK");
    expect(tabStopId([], "AL")).toBeUndefined();
  });
});

describe("nextShapeId", () => {
  it("moves to the next and previous shape with the arrow keys", () => {
    expect(nextShapeId(ids, "AL", "ArrowRight")).toBe("AZ");
    expect(nextShapeId(ids, "AL", "ArrowDown")).toBe("AZ");
    expect(nextShapeId(ids, "AL", "ArrowLeft")).toBe("AK");
    expect(nextShapeId(ids, "AL", "ArrowUp")).toBe("AK");
  });

  it("stops at either end instead of wrapping", () => {
    expect(nextShapeId(ids, "AZ", "ArrowRight")).toBe("AZ");
    expect(nextShapeId(ids, "AK", "ArrowLeft")).toBe("AK");
  });

  it("jumps to the first and last shape with Home and End", () => {
    expect(nextShapeId(ids, "AL", "Home")).toBe("AK");
    expect(nextShapeId(ids, "AL", "End")).toBe("AZ");
  });

  it("ignores other keys", () => {
    expect(nextShapeId(ids, "AL", "Enter")).toBeUndefined();
  });

  it("starts from the first shape when the current one was filtered out", () => {
    expect(nextShapeId(ids, "TX", "ArrowRight")).toBe("AK");
  });
});
