import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { theme } from "@/theme/theme.ts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

describe("theme", () => {
  it("uses the card radius token as MUI's base radius", () => {
    const radius = /--electa-radius:\s*(\d+)px/.exec(css)?.[1];
    expect(`${theme.shape.borderRadius}`).toBe(radius);
  });

  it("gives keyboard-focused MUI controls the focus token outline", () => {
    const overrides = JSON.stringify(theme.components?.MuiButtonBase?.styleOverrides);
    expect(overrides).toContain(".Mui-focusVisible");
    expect(overrides).toContain("3px solid var(--electa-focus)");
  });

  it("colours toggle options from tokens: muted, and ink on the soft accent when selected", () => {
    const overrides = JSON.stringify(theme.components?.MuiToggleButton?.styleOverrides);
    expect(overrides).toContain('"color":"var(--electa-muted)"');
    expect(overrides).toContain('"color":"var(--electa-ink)"');
    expect(overrides).toContain('"backgroundColor":"var(--electa-accent-soft)"');
  });
});
