import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { contrast, readTokens } from "@/theme/contrast.ts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

// Text needs 4.5:1 (WCAG 1.4.3); map fills and chart marks need 3:1 against their neighbours
// (WCAG 1.4.11).
const TEXT_PAIRS = [
  ["ink", "bg"],
  ["ink", "surface"],
  ["ink", "surface-2"],
  ["muted", "bg"],
  ["muted", "surface"],
  ["muted", "surface-2"],
  ["accent", "surface"],
  ["accent", "bg"],
  ["accent-ink", "accent"],
  ["accent", "accent-soft"],
  ["ink", "accent-soft"],
  ["bad", "surface"],
  ["ok", "surface"],
  ["warn", "surface"],
] as const;

const GRAPHIC_PAIRS = [
  ["dem", "no-race"],
  ["rep", "no-race"],
  ["ind", "no-race"],
  ["dem", "surface"],
  ["rep", "surface"],
  ["dem", "map-edge"],
  ["rep", "map-edge"],
  ["ind", "map-edge"],
  ["line-strong", "surface"],
  ["line-strong", "bg"],
  ["uncalled", "no-race"],
  ["uncalled", "surface"],
] as const;

describe.each([":root", ".dark"] as const)("tokens in %s", (selector) => {
  const tokens = readTokens(css, selector);
  const ratio = (a: string, b: string) => contrast(tokens[a] ?? "", tokens[b] ?? "");

  it.each(TEXT_PAIRS)("%s on %s meets 4.5:1 for text", (fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(GRAPHIC_PAIRS)("%s next to %s meets 3:1 for graphics", (a, b) => {
    expect(ratio(a, b)).toBeGreaterThanOrEqual(3);
  });
});

describe("colour tokens", () => {
  it("are defined for both light and dark", () => {
    const light = Object.keys(readTokens(css, ":root")).toSorted();
    const dark = Object.keys(readTokens(css, ".dark")).toSorted();
    expect(dark).toEqual(light);
  });
});

describe("contrast", () => {
  it("matches the WCAG reference values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
});
