import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { readTokens } from "@/theme/contrast.ts";
import { THEME_COLOR } from "@/theme/theme-color.ts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

describe("THEME_COLOR", () => {
  it("matches the page background token in both schemes", () => {
    expect(THEME_COLOR.light).toBe(readTokens(css, ":root")["bg"]);
    expect(THEME_COLOR.dark).toBe(readTokens(css, ".dark")["bg"]);
  });
});
