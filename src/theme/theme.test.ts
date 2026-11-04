import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { theme } from "@/theme/theme.ts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

describe("theme", () => {
  it("uses the card radius token as MUI's base radius", () => {
    const radius = /--electa-radius:\s*(\d+)px/.exec(css)?.[1];
    expect(`${theme.shape.borderRadius}`).toBe(radius);
  });
});
